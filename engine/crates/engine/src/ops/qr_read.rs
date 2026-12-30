use image::{DynamicImage, GrayImage, Luma, imageops};
use rayon::prelude::*;
use rqrr::PreparedImage;
use serde::Serialize;
use serde_json::json;

use crate::error::Result;
use crate::job::{Job, Reply};
use crate::raster;

const MAX_PIXELS: f64 = 12_000_000.0;
const HALF_FROM: u32 = 700;
const DOUBLE_BELOW: u32 = 500;
/// White added around the picture, for codes cropped to their edge.
const PAD: u32 = 24;
const MAX_ROUNDS: usize = 20;

type Quad = [[f64; 2]; 4];

#[derive(Serialize)]
struct Code {
    text: String,
    corners: [[i64; 2]; 4],
}

/// One prepared copy of the picture and how much larger the picture itself is.
struct Variant {
    image: GrayImage,
    scale: f64,
}

pub fn run(job: &Job) -> Result<Reply> {
    let codes = find(&raster::open(job.input()?)?);
    Ok(Reply::facts(json!({ "codes": codes })))
}

fn find(image: &DynamicImage) -> Vec<Code> {
    let found: Vec<Code> = variants(image).into_par_iter().flat_map_iter(read).collect();
    let mut codes: Vec<Code> = vec![];
    for code in found {
        if !codes.iter().any(|known| same(known, &code)) {
            codes.push(code);
        }
    }
    codes.sort_by_key(|code| (code.corners[0][1], code.corners[0][0]));
    codes
}

fn variants(image: &DynamicImage) -> Vec<Variant> {
    let full = raster::grey_on_white(image);
    let (width, height) = raster::fit_pixels(full.width(), full.height(), MAX_PIXELS);
    let base = if width == full.width() { full } else { resize(&full, width, height) };
    let scale = f64::from(image.width()) / f64::from(width);
    let mut inverted = base.clone();
    imageops::invert(&mut inverted);

    let mut variants = vec![];
    let long = width.max(height);
    if long >= HALF_FROM {
        let half = resize(&base, (width / 2).max(1), (height / 2).max(1));
        variants.push(Variant { image: half, scale: scale * 2.0 });
    }
    if long < DOUBLE_BELOW {
        variants.push(Variant { image: resize(&base, width * 2, height * 2), scale: scale / 2.0 });
    }
    variants.push(Variant { image: two_tone(&base), scale });
    variants.push(Variant { image: inverted, scale });
    variants.insert(0, Variant { image: base, scale });
    variants
}

fn resize(image: &GrayImage, width: u32, height: u32) -> GrayImage {
    imageops::resize(image, width, height, imageops::FilterType::Triangle)
}

/// Black and white, split where the two groups of greys differ most (Otsu). Helps with faint codes and grey boxes.
fn two_tone(image: &GrayImage) -> GrayImage {
    let mut counts = [0.0f64; 256];
    image.pixels().for_each(|pixel| counts[usize::from(pixel.0[0])] += 1.0);
    let total: f64 = counts.iter().sum();
    let sum: f64 = counts.iter().enumerate().map(|(value, count)| value as f64 * count).sum();
    let (mut dark, mut dark_sum) = (0.0, 0.0);
    let (mut best, mut split) = (0.0, 0);
    for (value, count) in counts.iter().enumerate() {
        dark += count;
        dark_sum += value as f64 * count;
        let light = total - dark;
        if dark == 0.0 || light == 0.0 {
            continue;
        }
        let spread = dark * light * (dark_sum / dark - (sum - dark_sum) / light).powi(2);
        if spread > best {
            (best, split) = (spread, value);
        }
    }
    let mut out = image.clone();
    out.pixels_mut().for_each(|pixel| pixel.0[0] = if usize::from(pixel.0[0]) <= split { 0 } else { 255 });
    out
}

/// rqrr mixes up the corners of neighbouring codes, so found ones are painted over and the rest is searched again.
fn read(variant: Variant) -> Vec<Code> {
    let (width, height) = variant.image.dimensions();
    let mut page = GrayImage::from_pixel(width + PAD * 2, height + PAD * 2, Luma([255]));
    imageops::replace(&mut page, &variant.image, i64::from(PAD), i64::from(PAD));
    let place = |value: f64| ((value - f64::from(PAD)) * variant.scale).round() as i64;
    let mut codes = vec![];
    for _ in 0..MAX_ROUNDS {
        let found = decode(&page);
        if found.is_empty() {
            break;
        }
        for (text, corners) in found {
            erase(&mut page, &corners);
            codes.push(Code { text, corners: corners.map(|corner| corner.map(place)) });
        }
    }
    codes
}

fn decode(page: &GrayImage) -> Vec<(String, Quad)> {
    let read = |grid: rqrr::Grid<_>| {
        let mut bytes = vec![];
        let size = grid.decode_to(&mut bytes).ok()?.version.to_size() as f64;
        Some((text(bytes), corners(&grid.bounds, size)))
    };
    PreparedImage::prepare(page.clone()).detect_grids().into_iter().filter_map(read).collect()
}

/// rqrr reports the bounds one module too far to the right and the bottom.
fn corners(bounds: &[rqrr::Point; 4], size: f64) -> Quad {
    let origin = [f64::from(bounds[0].x), f64::from(bounds[0].y)];
    bounds.each_ref().map(|corner| {
        let shrink = |value: i32, from: f64| from + (f64::from(value) - from) * size / (size + 1.0);
        [shrink(corner.x, origin[0]), shrink(corner.y, origin[1])]
    })
}

fn erase(page: &mut GrayImage, corners: &Quad) {
    let range = |axis: usize, limit: u32| {
        let values = || corners.iter().map(|corner| corner[axis]);
        let from = values().fold(f64::MAX, f64::min).max(0.0) as u32;
        from..(values().fold(0.0, f64::max).ceil() as u32 + 1).min(limit)
    };
    let (columns, rows) = (range(0, page.width()), range(1, page.height()));
    for y in rows {
        for x in columns.clone() {
            if is_inside(corners, f64::from(x), f64::from(y)) {
                page.put_pixel(x, y, Luma([255]));
            }
        }
    }
}

/// `corners` go clockwise.
fn is_inside(corners: &Quad, x: f64, y: f64) -> bool {
    (0..4).all(|index| {
        let ([ax, ay], [bx, by]) = (corners[index], corners[(index + 1) % 4]);
        (bx - ax) * (y - ay) - (by - ay) * (x - ax) >= -(bx - ax).hypot(by - ay)
    })
}

/// Old encoders write Latin-1, which is one character per byte.
fn text(bytes: Vec<u8>) -> String {
    String::from_utf8(bytes).unwrap_or_else(|error| error.into_bytes().into_iter().map(char::from).collect())
}

fn same(a: &Code, b: &Code) -> bool {
    let centre = |code: &Code, axis: usize| code.corners.iter().map(|corner| corner[axis]).sum::<i64>() / 4;
    let size = (a.corners[0][0] - a.corners[2][0]).abs().max((a.corners[0][1] - a.corners[2][1]).abs());
    a.text == b.text && (0..2).all(|axis| (centre(a, axis) - centre(b, axis)).abs() < size / 2 + 1)
}

#[cfg(test)]
mod tests;
