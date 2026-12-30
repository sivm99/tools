use std::collections::{HashMap, HashSet};

use lopdf::{Dictionary, Document, Object, ObjectId, Stream};
use rayon::prelude::*;

use super::raster::{Raster, decode};
use super::usage::Usage;

/// Pixels worked on at the same time. Keeps a file full of huge scans within the memory limit.
const PIXELS_AT_ONCE: i64 = 40_000_000;

pub struct Settings {
    pub dpi: f64,
    pub quality: u8,
    pub grayscale: bool,
}

struct Task {
    id: ObjectId,
    pixels: i64,
    /// The size in points at which it is drawn.
    drawn: (f64, f64),
    is_mask: bool,
}

/// Returns how many pictures were replaced.
pub fn shrink(doc: &mut Document, pages: &[ObjectId], settings: &Settings) -> usize {
    let tasks = tasks(doc, pages);
    let mut count = 0;
    let mut rest = tasks.as_slice();
    while !rest.is_empty() {
        let mut pixels = 0;
        let fits = |task: &&Task| {
            pixels += task.pixels;
            pixels <= PIXELS_AT_ONCE
        };
        let (batch, later) = rest.split_at(rest.iter().take_while(fits).count().max(1));
        let done: Vec<_> = batch.par_iter().filter_map(|task| Some((task.id, work(doc, task, settings)?))).collect();
        count += done.len();
        for (id, stream) in done {
            doc.set_object(id, stream);
        }
        rest = later;
    }
    count
}

fn tasks(doc: &Document, pages: &[ObjectId]) -> Vec<Task> {
    let usage = Usage::of(doc, pages);
    let images: Vec<_> = doc.objects.iter().filter_map(|(&id, object)| Some((id, image(object)?))).collect();
    let mut masks: HashMap<ObjectId, (f64, f64)> = HashMap::new();
    let mut fixed = HashSet::new();
    for &(id, dict) in &images {
        let Ok(mask) = dict.get(b"SMask").and_then(Object::as_reference) else { continue };
        // A matte ties the picture's pixels to its mask's.
        if doc.get_object(mask).and_then(Object::as_stream).is_ok_and(|mask| mask.dict.has(b"Matte")) {
            fixed.extend([id, mask]);
        }
        let (drawn, size) = (usage.size(id), masks.entry(mask).or_default());
        *size = (size.0.max(drawn.0), size.1.max(drawn.1));
    }
    let task = |&(id, dict): &(ObjectId, &Dictionary)| {
        let side = |key: &[u8]| dict.get_deref(key, doc).and_then(Object::as_i64).unwrap_or(0).clamp(0, 65_000);
        let mask = masks.get(&id).copied();
        let drawn = mask.unwrap_or_else(|| usage.size(id));
        Task { id, pixels: side(b"Width") * side(b"Height"), drawn, is_mask: mask.is_some() }
    };
    images.iter().filter(|(id, dict)| !fixed.contains(id) && is_plain(doc, dict)).map(task).collect()
}

fn image(object: &Object) -> Option<&Dictionary> {
    let stream = object.as_stream().ok()?;
    let is_image = stream.dict.get(b"Subtype").and_then(Object::as_name).is_ok_and(|kind| kind == b"Image");
    is_image.then_some(&stream.dict)
}

/// Stencils, and pictures where one exact colour is see-through, don't survive a change of their pixels.
fn is_plain(doc: &Document, dict: &Dictionary) -> bool {
    let is_stencil = dict.get_deref(b"ImageMask", doc).and_then(Object::as_bool).unwrap_or(false);
    let has_color_key = dict.get_deref(b"Mask", doc).is_ok_and(|mask| mask.as_array().is_ok());
    !is_stencil && !has_color_key
}

fn work(doc: &Document, task: &Task, settings: &Settings) -> Option<Stream> {
    let original = doc.get_object(task.id).and_then(Object::as_stream).ok()?;
    let decode_range = decode_range(doc, &original.dict);
    let raster = decode(doc, original)?;
    let is_palette = original.dict.get_deref(b"ColorSpace", doc).is_ok_and(|space| *space != raster.space);
    if is_palette && decode_range != Range::Normal {
        return None;
    }
    let (width, height) = target(&raster, task.drawn, settings.dpi);
    let (is_smaller, was_jpeg) = ((width, height) != (raster.width, raster.height), raster.was_jpeg);
    let mut raster = if is_smaller { raster.resized(width, height)? } else { raster };
    let mut dict = original.dict.clone();
    if task.is_mask {
        return if was_jpeg { None } else { smaller(original, packed(dict, &raster)?, 1.0) };
    }
    let to_gray = settings.grayscale && raster.channels > 1 && decode_range != Range::Other;
    if to_gray {
        if decode_range == Range::Flipped {
            raster.data.iter_mut().for_each(|value| *value = 255 - *value);
        }
        dict.remove(b"Decode");
        raster = raster.into_gray();
    }
    let best = jpeg(dict.clone(), &raster, settings.quality)?;
    if to_gray {
        let exact = packed(dict, &raster)?;
        return Some(if exact.content.len() < best.content.len() { exact } else { best });
    }
    // Encoding a JPEG again costs quality, so it has to be worth it.
    smaller(original, best, if was_jpeg && !is_smaller { 0.85 } else { 1.0 })
}

fn smaller(original: &Stream, new: Stream, needed: f64) -> Option<Stream> {
    ((new.content.len() as f64) < original.content.len() as f64 * needed).then_some(new)
}

fn target(raster: &Raster, drawn: (f64, f64), dpi: f64) -> (usize, usize) {
    let (width, height) = (raster.width as f64, raster.height as f64);
    let scale = (drawn.0 / 72.0 * dpi / width).max(drawn.1 / 72.0 * dpi / height);
    // A few pixels less only blur the picture.
    if !(0.0..0.9).contains(&scale) {
        return (raster.width, raster.height);
    }
    ((width * scale).ceil().max(1.0) as usize, (height * scale).ceil().max(1.0) as usize)
}

#[derive(PartialEq)]
enum Range {
    Normal,
    Flipped,
    Other,
}

fn decode_range(doc: &Document, dict: &Dictionary) -> Range {
    let Some(values) = crate::pdf::frame::floats(doc, dict, b"Decode") else { return Range::Normal };
    let all = |pair: [f64; 2]| values.chunks(2).all(|values| values == pair);
    if all([0.0, 1.0]) {
        Range::Normal
    } else if all([1.0, 0.0]) {
        Range::Flipped
    } else {
        Range::Other
    }
}

fn describe(mut dict: Dictionary, raster: &Raster) -> Dictionary {
    for key in [&b"DecodeParms"[..], b"Filter", b"Metadata"] {
        dict.remove(key);
    }
    dict.set("Width", raster.width as i64);
    dict.set("Height", raster.height as i64);
    dict.set("BitsPerComponent", 8);
    dict.set("ColorSpace", raster.space.clone());
    dict
}

fn jpeg(dict: Dictionary, raster: &Raster, quality: u8) -> Option<Stream> {
    let mut dict = describe(dict, raster);
    dict.set("Filter", "DCTDecode");
    Some(Stream::new(dict, raster.to_jpeg(quality)?).with_compression(false))
}

fn packed(dict: Dictionary, raster: &Raster) -> Option<Stream> {
    let mut stream = Stream::new(describe(dict, raster), raster.data.clone());
    stream.compress().ok()?;
    Some(stream)
}
