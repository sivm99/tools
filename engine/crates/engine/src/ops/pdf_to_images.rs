use std::fs::File;
use std::io::{BufWriter, Write};

use hayro::hayro_interpret::InterpreterSettings;
use hayro::hayro_syntax::{Pdf, page::Page};
use hayro::vello_cpu::color::palette::css::WHITE;
use hayro::vello_cpu::peniko::ImageAlphaType;
use hayro::{PixmapSettings, RenderCache, RenderSettings};
use image::codecs::jpeg::{JpegEncoder, PixelDensity};
use image::codecs::png::{CompressionType, FilterType, PngEncoder};
use image::{ImageError, RgbImage};
use rayon::prelude::*;
use serde::Deserialize;
use serde_json::json;
use zip::write::SimpleFileOptions;
use zip::{CompressionMethod, ZipWriter};

use crate::error::{Error, Result};
use crate::job::{Job, OutFile, Reply};
use crate::pdf::pages::select;
use crate::view;

const MAX_PAGE_PIXELS: f64 = 40_000_000.0;
const MAX_SIDE: f64 = 30_000.0;
/// What all threads together may hold, so eight huge pages don't meet the memory cap.
const MAX_PIXELS_AT_ONCE: f64 = 160_000_000.0;
/// `limits` kills the process at 600 MB.
const MAX_ZIP: usize = 500 * 1024 * 1024;

#[derive(Deserialize)]
struct Options {
    format: Format,
    dpi: u16,
    quality: u8,
    pages: String,
}

#[derive(Deserialize, Clone, Copy)]
#[serde(rename_all = "lowercase")]
enum Format {
    Png,
    Jpeg,
}

impl Format {
    fn extension(self) -> &'static str {
        match self {
            Self::Png => "png",
            Self::Jpeg => "jpg",
        }
    }
}

struct Picture {
    bytes: Vec<u8>,
    width: u32,
    height: u32,
}

pub fn run(job: &Job) -> Result<Reply> {
    let input = job.input()?;
    let options: Options = job.options()?;
    let pdf = view::open(input)?;
    let pages = select(&options.pages, pdf.pages().len())?;
    let [page] = pages[..] else {
        return zipped(job, &pdf, &pages, &options);
    };
    let picture = render(&pdf.pages()[page], &RenderCache::new(), &options)?;
    let meta = json!({ "pages": 1, "width": picture.width, "height": picture.height });
    Reply::file(&job.out_dir, format!("{}.{}", input.stem(), options.format.extension()), &picture.bytes, meta)
}

fn zipped(job: &Job, pdf: &Pdf, pages: &[usize], options: &Options) -> Result<Reply> {
    let stem = job.input()?.stem();
    let entry = stem.replace(['/', '\\'], "_");
    let digits = pages.iter().max().map_or(2, |last| (last + 1).to_string().len().max(2));
    let path = job.out_dir.join("out");
    let mut zip = ZipWriter::new(BufWriter::new(File::create(&path)?));
    let stored = SimpleFileOptions::default().compression_method(CompressionMethod::Stored);
    let largest = pages.iter().map(|&page| target(&pdf.pages()[page], options.dpi).pixels()).fold(1.0, f64::max);
    let threads = view::pool((MAX_PIXELS_AT_ONCE / largest) as usize)?;
    let mut size = (0, 0);
    let mut total = 0;
    for batch in pages.chunks(threads.current_num_threads() * 4) {
        let pictures = threads.install(|| render_all(pdf, batch, options))?;
        for (page, picture) in batch.iter().zip(pictures) {
            total += picture.bytes.len();
            if total > MAX_ZIP {
                return Err(Error::invalid("The images would be too large. Pick fewer pages or a lower quality"));
            }
            let name = format!("{entry}-{:0digits$}.{}", page + 1, options.format.extension());
            zip.start_file(name, stored).map_err(internal)?;
            zip.write_all(&picture.bytes)?;
            if size == (0, 0) {
                size = (picture.width, picture.height);
            }
        }
    }
    zip.finish().map_err(internal)?.flush()?;
    Ok(Reply {
        files: vec![OutFile { path, name: format!("{stem}.zip") }],
        meta: json!({ "pages": pages.len(), "width": size.0, "height": size.1 }),
    })
}

fn internal(error: zip::result::ZipError) -> Error {
    Error::new("internal", error.to_string())
}

fn render_all(pdf: &Pdf, pages: &[usize], options: &Options) -> Result<Vec<Picture>> {
    let all = pdf.pages();
    pages.par_iter().map_init(RenderCache::new, |cache, &page| render(&all[page], cache, options)).collect()
}

/// Pixels of a page at the asked dpi, or less when that would be too many.
struct Target {
    width: f64,
    height: f64,
    scale: f64,
}

impl Target {
    fn pixels(&self) -> f64 {
        self.width * self.height
    }
}

fn target(page: &Page, dpi: u16) -> Target {
    let (width, height) = page.render_dimensions();
    let (width, height) = (f64::from(width), f64::from(height));
    let scale = (f64::from(dpi) / 72.0)
        .min((MAX_PAGE_PIXELS / (width * height)).sqrt())
        .min(MAX_SIDE / width.max(height));
    Target { width: (width * scale).round().max(1.0), height: (height * scale).round().max(1.0), scale }
}

fn render<'a>(page: &'a Page<'a>, cache: &RenderCache<'a>, options: &Options) -> Result<Picture> {
    let target = target(page, options.dpi);
    let (width, height) = page.render_dimensions();
    // hayro cuts fractions off, so aim just past the whole pixel.
    let settings = PixmapSettings {
        x_scale: ((target.width + 0.01) / f64::from(width)) as f32,
        y_scale: ((target.height + 0.01) / f64::from(height)) as f32,
        bg_color: WHITE,
    };
    let pixmap = hayro::render(page, cache, &InterpreterSettings::default(), &RenderSettings::default(), &settings);
    let (width, height) = (u32::from(pixmap.width()), u32::from(pixmap.height()));
    let pixels = pixmap.take_rgba8(ImageAlphaType::AlphaPremultiplied);
    let rgb: Vec<u8> = pixels.as_chunks::<4>().0.iter().flat_map(|&[r, g, b, _]| [r, g, b]).collect();
    drop(pixels);
    let image = RgbImage::from_raw(width, height, rgb).ok_or_else(Error::damaged)?;
    let dpi = (target.scale * 72.0).round() as u16;
    let bytes = encode(&image, options, dpi).map_err(|error| Error::new("internal", error.to_string()))?;
    Ok(Picture { bytes, width, height })
}

fn encode(image: &RgbImage, options: &Options, dpi: u16) -> Result<Vec<u8>, ImageError> {
    let mut bytes = vec![];
    match options.format {
        Format::Png => image.write_with_encoder(PngEncoder::new_with_quality(
            &mut bytes,
            CompressionType::Default,
            FilterType::Adaptive,
        ))?,
        Format::Jpeg => {
            let mut encoder = JpegEncoder::new_with_quality(&mut bytes, options.quality);
            encoder.set_pixel_density(PixelDensity::dpi(dpi));
            image.write_with_encoder(encoder)?;
        }
    }
    Ok(bytes)
}

#[cfg(test)]
mod tests;
