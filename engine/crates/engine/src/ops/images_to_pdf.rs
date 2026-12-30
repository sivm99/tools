use image::metadata::Orientation;
use image::{DynamicImage, ImageFormat, codecs::jpeg::JpegEncoder};
use krilla::error::KrillaError;
use krilla::geom::{PathBuilder, Rect, Size, Transform};
use krilla::image::Image;
use krilla::page::PageSettings;
use krilla::paint::FillRule;
use krilla::surface::{Location, Surface};
use krilla::{Document, SerializeSettings};
use serde::Deserialize;
use serde_json::json;

use crate::error::{Error, Result};
use crate::job::{Input, Job, Reply};
use crate::jpeg_privacy;
use crate::raster::{self, Raster};

const A4: (f32, f32) = (595.28, 841.89);
const LETTER: (f32, f32) = (612.0, 792.0);
/// 96 dpi in points.
const PX: f32 = 0.75;
/// Readers refuse larger pages.
const MAX_SIDE: f32 = 14_400.0;
/// All pictures of one job that have to be unpacked. JPEGs don't.
const MAX_TOTAL_PIXELS: u64 = 400_000_000;

#[derive(Deserialize)]
struct Options {
    page: Page,
    orientation: Turn,
    margin: f32,
    fit: Fit,
}

#[derive(Deserialize, PartialEq, Clone, Copy)]
#[serde(rename_all = "lowercase")]
enum Page {
    Fit,
    A4,
    Letter,
}

#[derive(Deserialize)]
#[serde(rename_all = "lowercase")]
enum Turn {
    Auto,
    Portrait,
    Landscape,
}

#[derive(Deserialize, PartialEq)]
#[serde(rename_all = "lowercase")]
enum Fit {
    Contain,
    Cover,
}

/// Where the picture goes: the page, the area inside its margins and the picture itself.
struct Layout {
    page: (f32, f32),
    area: Rect,
    picture: Rect,
}

pub fn run(job: &Job) -> Result<Reply> {
    let options: Options = job.options()?;
    let first = job.input()?;
    let mut document = Document::new_with(SerializeSettings { enable_tagging: false, ..Default::default() });
    let mut unpacked = 0;
    for (index, input) in job.inputs.iter().enumerate() {
        let raster = raster::probe(input)?;
        if raster.format != ImageFormat::Jpeg {
            unpacked += u64::from(raster.width) * u64::from(raster.height);
        }
        if unpacked > MAX_TOTAL_PIXELS {
            return Err(Error::invalid("These images are too large together. Add fewer at a time"));
        }
        add_page(&mut document, input, raster, index, &options)?;
    }
    let bytes = document.finish().map_err(|error| explain(&error, &job.inputs))?;
    let name = if job.inputs.len() == 1 { format!("{}.pdf", first.stem()) } else { "images.pdf".into() };
    Reply::file(&job.out_dir, name, &bytes, json!({ "pages": job.inputs.len() }))
}

fn explain(error: &KrillaError, inputs: &[Input]) -> Error {
    let KrillaError::Image(_, Some(location), _) = error else {
        return Error::invalid("These images couldn't be put into a PDF");
    };
    let input = inputs.get(location.get() as usize - 1);
    input.map_or_else(Error::damaged, |input| raster::unreadable(&input.name))
}

fn add_page(document: &mut Document, input: &Input, raster: Raster, index: usize, options: &Options) -> Result<()> {
    let orientation = raster.orientation;
    let size = shown_size(&raster);
    let image = embed(raster, &input.name)?;
    let layout = layout(size, options).ok_or_else(|| raster::unreadable(&input.name))?;
    let settings = PageSettings::from_wh(layout.page.0, layout.page.1).ok_or_else(Error::damaged)?;
    let mut page = document.start_page_with(settings);
    let mut surface = page.surface();
    surface.set_location(Location::MIN.saturating_add(index as u64));
    draw(&mut surface, image, orientation, &layout, options.fit == Fit::Cover);
    surface.finish();
    page.finish();
    Ok(())
}

fn is_sideways(orientation: Orientation) -> bool {
    use Orientation::{Rotate90, Rotate90FlipH, Rotate270, Rotate270FlipH};
    matches!(orientation, Rotate90 | Rotate270 | Rotate90FlipH | Rotate270FlipH)
}

fn shown_size(raster: &Raster) -> (f32, f32) {
    let (width, height) = (raster.width as f32, raster.height as f32);
    if is_sideways(raster.orientation) { (height, width) } else { (width, height) }
}

/// JPEG, PNG and lossless WebP go in as they are. The rest is unpacked first.
fn embed(raster: Raster, name: &str) -> Result<Image> {
    let failed = |_| raster::unreadable(name);
    match raster.format {
        ImageFormat::Jpeg => {
            let clean = jpeg_privacy::strip(&raster.bytes);
            let bytes = match clean {
                Some(bytes) => bytes,
                None => jpeg(&Raster { orientation: Orientation::NoTransforms, ..raster }.decode(name)?, name)?,
            };
            Image::from_jpeg(bytes.into(), false).map_err(failed)
        }
        ImageFormat::Png => Image::from_png(raster.bytes.into(), false).map_err(failed),
        format => {
            let lossy = format == ImageFormat::WebP && raster.bytes.windows(4).take(4096).any(|tag| tag == b"VP8 ");
            let pixels = Raster { orientation: Orientation::NoTransforms, ..raster }.decode(name)?;
            if lossy && !pixels.color().has_alpha() {
                return Image::from_jpeg(jpeg(&pixels, name)?.into(), false).map_err(failed);
            }
            let (width, height) = (pixels.width(), pixels.height());
            Ok(Image::from_rgba8(pixels.into_rgba8().into_raw(), width, height))
        }
    }
}

/// PDF has no lossy WebP; unpacked, a photo would grow about ten times.
fn jpeg(pixels: &DynamicImage, name: &str) -> Result<Vec<u8>> {
    let mut bytes = vec![];
    pixels
        .write_with_encoder(JpegEncoder::new_with_quality(&mut bytes, 92))
        .map_err(|_| raster::unreadable(name))?;
    Ok(bytes)
}

fn layout((width, height): (f32, f32), options: &Options) -> Option<Layout> {
    let margin = options.margin;
    let page = match options.page {
        Page::Fit => {
            let scale = PX.min((MAX_SIDE - margin * 2.0) / width.max(height));
            // Readers refuse pages under 3 pt.
            ((width * scale + margin * 2.0).max(3.0), (height * scale + margin * 2.0).max(3.0))
        }
        Page::A4 => turned(A4, &options.orientation, width > height),
        Page::Letter => turned(LETTER, &options.orientation, width > height),
    };
    let area = Rect::from_xywh(margin, margin, page.0 - margin * 2.0, page.1 - margin * 2.0)?;
    let scales = (area.width() / width, area.height() / height);
    let scale = if options.fit == Fit::Cover { scales.0.max(scales.1) } else { scales.0.min(scales.1) };
    let (w, h) = (width * scale, height * scale);
    let left = area.left() + (area.width() - w) / 2.0;
    let top = area.top() + (area.height() - h) / 2.0;
    Some(Layout { page, area, picture: Rect::from_xywh(left, top, w, h)? })
}

fn turned((short, long): (f32, f32), turn: &Turn, wide: bool) -> (f32, f32) {
    let landscape = match turn {
        Turn::Auto => wide,
        Turn::Portrait => false,
        Turn::Landscape => true,
    };
    if landscape { (long, short) } else { (short, long) }
}

fn draw(surface: &mut Surface, image: Image, orientation: Orientation, layout: &Layout, clip: bool) {
    let (width, height) = (layout.picture.width(), layout.picture.height());
    let stored = if is_sideways(orientation) { (height, width) } else { (width, height) };
    let Some(size) = Size::from_wh(stored.0, stored.1) else { return };
    let mut frame = PathBuilder::new();
    frame.push_rect(layout.area);
    let frame = frame.finish().filter(|_| clip);
    if let Some(frame) = &frame {
        surface.push_clip_path(frame, &FillRule::NonZero);
    }
    surface.push_transform(&upright(orientation, &layout.picture));
    surface.draw_image(image, size);
    surface.pop();
    if frame.is_some() {
        surface.pop();
    }
}

/// Turns the stored picture upright inside `at`.
fn upright(orientation: Orientation, at: &Rect) -> Transform {
    let (left, top, width, height) = (at.left(), at.top(), at.width(), at.height());
    let (right, bottom) = (left + width, top + height);
    let row = Transform::from_row;
    match orientation {
        Orientation::NoTransforms => row(1.0, 0.0, 0.0, 1.0, left, top),
        Orientation::FlipHorizontal => row(-1.0, 0.0, 0.0, 1.0, right, top),
        Orientation::Rotate180 => row(-1.0, 0.0, 0.0, -1.0, right, bottom),
        Orientation::FlipVertical => row(1.0, 0.0, 0.0, -1.0, left, bottom),
        Orientation::Rotate90FlipH => row(0.0, 1.0, 1.0, 0.0, left, top),
        Orientation::Rotate90 => row(0.0, 1.0, -1.0, 0.0, right, top),
        Orientation::Rotate270FlipH => row(0.0, -1.0, -1.0, 0.0, right, bottom),
        Orientation::Rotate270 => row(0.0, -1.0, 1.0, 0.0, left, bottom),
    }
}

#[cfg(test)]
mod tests;
