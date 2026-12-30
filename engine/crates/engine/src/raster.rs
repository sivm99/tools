//! Opens uploaded images without letting a small file claim a huge canvas.

use std::io::Cursor;

use image::metadata::Orientation;
use image::{DynamicImage, GrayImage, ImageDecoder, ImageFormat, ImageReader, Limits, Luma, imageops};

use crate::error::{Error, Result};
use crate::job::Input;

const MAX_PIXELS: u64 = 100_000_000;
const MAX_ALLOC: u64 = 900 * 1024 * 1024;

pub struct Raster {
    pub bytes: Vec<u8>,
    pub format: ImageFormat,
    /// As stored, before `orientation` is applied.
    pub width: u32,
    pub height: u32,
    pub orientation: Orientation,
}

/// Reads the headers only.
pub fn probe(input: &Input) -> Result<Raster> {
    let bytes = std::fs::read(&input.path)?;
    let reader = ImageReader::new(Cursor::new(&bytes)).with_guessed_format()?;
    let format = reader.format().ok_or_else(|| unreadable(&input.name))?;
    let mut decoder = reader.into_decoder().map_err(|_| unreadable(&input.name))?;
    let (width, height) = decoder.dimensions();
    if width == 0 || height == 0 {
        return Err(unreadable(&input.name));
    }
    if u64::from(width) * u64::from(height) > MAX_PIXELS {
        return Err(Error::invalid(format!("{} is too large. The limit is 100 megapixels", input.name)));
    }
    let orientation = decoder.orientation().unwrap_or(Orientation::NoTransforms);
    drop(decoder);
    Ok(Raster { bytes, format, width, height, orientation })
}

impl Raster {
    /// The pixels, turned the way a viewer shows them.
    pub fn decode(&self, name: &str) -> Result<DynamicImage> {
        let mut reader = ImageReader::with_format(Cursor::new(&self.bytes), self.format);
        let mut limits = Limits::default();
        limits.max_alloc = Some(MAX_ALLOC);
        reader.limits(limits);
        let mut image = reader.decode().map_err(|_| unreadable(name))?;
        image.apply_orientation(self.orientation);
        Ok(image)
    }
}

pub fn open(input: &Input) -> Result<DynamicImage> {
    probe(input)?.decode(&input.name)
}

pub fn unreadable(name: &str) -> Error {
    Error::new("damaged", format!("{name} is damaged or isn't an image"))
}

/// The size that keeps `width` × `height` under `max` pixels.
pub fn fit_pixels(width: u32, height: u32, max: f64) -> (u32, u32) {
    let scale = (max / (f64::from(width) * f64::from(height))).sqrt().min(1.0);
    let side = |value: u32| ((f64::from(value) * scale).round() as u32).max(1);
    (side(width), side(height))
}

/// Grey pixels with transparency shown on white.
pub fn grey_on_white(image: &DynamicImage) -> GrayImage {
    if !image.color().has_alpha() {
        return image.to_luma8();
    }
    let source = image.to_luma_alpha8();
    GrayImage::from_fn(source.width(), source.height(), |x, y| {
        let [value, alpha] = source.get_pixel(x, y).0.map(u32::from);
        Luma([((value * alpha + 255 * (255 - alpha)) / 255) as u8])
    })
}

pub fn shrink(image: DynamicImage, max: f64) -> DynamicImage {
    let (width, height) = fit_pixels(image.width(), image.height(), max);
    if (width, height) == (image.width(), image.height()) {
        return image;
    }
    image.resize_exact(width, height, imageops::FilterType::Triangle)
}
