use image::imageops::{FilterType, resize};
use image::{ImageBuffer, Luma, Pixel, Rgb, Rgba};
use jpeg_encoder::{ColorType, Encoder, SamplingFactor};
use lopdf::{Dictionary, Document, Object, Stream};
use zune_core::bytestream::ZCursor;
use zune_core::colorspace::ColorSpace;
use zune_core::options::DecoderOptions;
use zune_jpeg::JpegDecoder;

use crate::pdf::MAX_STREAM;

const MAX_PIXELS: usize = 60_000_000;

/// Pixels as the PDF stores them: 1 (grey), 3 (RGB) or 4 (CMYK) bytes each.
pub struct Raster {
    pub width: usize,
    pub height: usize,
    pub channels: usize,
    pub data: Vec<u8>,
    /// What the channels mean, in the file's own words.
    pub space: Object,
    pub was_jpeg: bool,
}

enum Space {
    Plain(usize),
    Palette { channels: usize, base: Object, colors: Vec<u8> },
}

/// `None` for everything that is better left alone.
pub fn decode(doc: &Document, stream: &Stream) -> Option<Raster> {
    let dict = &stream.dict;
    let number = |key: &[u8]| dict.get_deref(key, doc).and_then(Object::as_i64).ok();
    let width = usize::try_from(number(b"Width")?).ok().filter(|side| (8..=65_000).contains(side))?;
    let height = usize::try_from(number(b"Height")?).ok().filter(|side| (8..=65_000).contains(side))?;
    if width * height > MAX_PIXELS {
        return None;
    }
    let space = dict.get_deref(b"ColorSpace", doc).ok()?;
    let filters = stream.filters().unwrap_or_default();
    if matches!(filters.last(), Some(&(b"DCTDecode" | b"DCT"))) {
        let Space::Plain(channels) = read_space(doc, space)? else { return None };
        let data = decode_jpeg(&before_jpeg(stream, filters.len())?, width, height, channels)?;
        return Some(Raster { width, height, channels, data, space: space.clone(), was_jpeg: true });
    }
    let bits = usize::try_from(number(b"BitsPerComponent")?).ok().filter(|bits| [2, 4, 8, 16].contains(bits))?;
    let kind = read_space(doc, space)?;
    let samples = if let Space::Plain(channels) = kind { channels } else { 1 };
    let expected = (width * samples * bits).div_ceil(8) * height;
    let packed = stream.get_plain_content_with_limit(expected + height + 65_536).ok()?;
    let packed = packed.get(..expected)?;
    let is_index = matches!(kind, Space::Palette { .. });
    let data = unpack(packed, width * samples, bits, is_index);
    let (channels, data, space) = match kind {
        Space::Plain(channels) => (channels, data, space.clone()),
        Space::Palette { channels, base, colors } => (channels, look_up(&data, &colors, channels), base),
    };
    Some(Raster { width, height, channels, data, space, was_jpeg: false })
}

fn read_space(doc: &Document, space: &Object) -> Option<Space> {
    let space = doc.dereference(space).ok()?.1;
    if let Object::Name(name) = space {
        return named(name).map(Space::Plain);
    }
    let list = space.as_array().ok()?;
    let part = |index: usize| doc.dereference(list.get(index)?).ok().map(|(_, value)| value);
    match part(0)?.as_name().ok()? {
        b"ICCBased" => {
            let channels = part(1)?.as_stream().ok()?.dict.get_deref(b"N", doc).and_then(Object::as_i64).ok()?;
            matches!(channels, 1 | 3 | 4).then_some(Space::Plain(channels as usize))
        }
        b"Indexed" | b"I" => {
            let base = part(1)?;
            let is_palette = base.as_array().is_ok_and(|base| base.first().is_some_and(is_indexed));
            if is_palette {
                return None;
            }
            let Space::Plain(channels) = read_space(doc, base)? else { return None };
            let colors = match part(3)? {
                Object::String(colors, _) => colors.clone(),
                Object::Stream(colors) => colors.get_plain_content_with_limit(65_536).ok()?,
                _ => return None,
            };
            Some(Space::Palette { channels, base: base.clone(), colors })
        }
        name => named(name).map(Space::Plain),
    }
}

fn is_indexed(name: &Object) -> bool {
    !matches!(name.as_name(), Ok(b"ICCBased" | b"CalRGB" | b"CalGray"))
}

fn named(name: &[u8]) -> Option<usize> {
    match name {
        b"DeviceGray" | b"CalGray" | b"G" => Some(1),
        b"DeviceRGB" | b"CalRGB" | b"RGB" => Some(3),
        b"DeviceCMYK" | b"CMYK" => Some(4),
        _ => None,
    }
}

/// The JPEG file itself, when it was packed once more.
fn before_jpeg(stream: &Stream, filters: usize) -> Option<Vec<u8>> {
    if filters == 1 {
        return Some(stream.content.clone());
    }
    let mut outer = Stream::new(Dictionary::new(), stream.content.clone());
    let names = stream.dict.get(b"Filter").and_then(Object::as_array).ok()?;
    outer.dict.set("Filter", names[..names.len() - 1].to_vec());
    outer.get_plain_content_with_limit(MAX_STREAM).ok()
}

fn decode_jpeg(bytes: &[u8], width: usize, height: usize, channels: usize) -> Option<Vec<u8>> {
    let mut decoder = JpegDecoder::new_with_options(ZCursor::new(bytes), DecoderOptions::new_fast());
    decoder.decode_headers().ok()?;
    let stored = match decoder.input_colorspace()? {
        ColorSpace::Luma => 1,
        ColorSpace::YCbCr | ColorSpace::RGB => 3,
        ColorSpace::CMYK | ColorSpace::YCCK => 4,
        _ => return None,
    };
    if decoder.dimensions()? != (width, height) || stored != channels {
        return None;
    }
    let target = [ColorSpace::Luma, ColorSpace::RGB, ColorSpace::CMYK][channels / 2];
    decoder.set_options(decoder.options().jpeg_set_out_colorspace(target));
    decoder.decode().ok().filter(|data| data.len() == width * height * channels)
}

fn unpack(packed: &[u8], per_row: usize, bits: usize, is_index: bool) -> Vec<u8> {
    match bits {
        8 => packed.to_vec(),
        16 => packed.iter().step_by(2).copied().collect(),
        _ => {
            let top = (1u8 << bits) - 1;
            let scale = if is_index { 1 } else { 255 / top };
            let row = |row: &[u8]| {
                let sample = |index: usize| (row[index * bits / 8] >> (8 - bits - index * bits % 8) & top) * scale;
                (0..per_row).map(sample).collect::<Vec<_>>()
            };
            packed.chunks_exact((per_row * bits).div_ceil(8)).flat_map(row).collect()
        }
    }
}

fn look_up(indexes: &[u8], colors: &[u8], channels: usize) -> Vec<u8> {
    let mut data = Vec::with_capacity(indexes.len() * channels);
    for &index in indexes {
        let start = usize::from(index) * channels;
        data.extend((start..start + channels).map(|at| colors.get(at).copied().unwrap_or(0)));
    }
    data
}

impl Raster {
    pub fn resized(self, width: usize, height: usize) -> Option<Self> {
        let data = match self.channels {
            1 => scale::<Luma<u8>>(self.data, (self.width, self.height), (width, height)),
            3 => scale::<Rgb<u8>>(self.data, (self.width, self.height), (width, height)),
            _ => scale::<Rgba<u8>>(self.data, (self.width, self.height), (width, height)),
        }?;
        Some(Self { width, height, data, ..self })
    }

    pub fn into_gray(self) -> Self {
        let mix = |r: u8, g: u8, b: u8| (u32::from(r) * 299 + u32::from(g) * 587 + u32::from(b) * 114) / 1000;
        let data = match self.channels {
            1 => return self,
            3 => self.data.as_chunks::<3>().0.iter().map(|&[r, g, b]| mix(r, g, b) as u8).collect(),
            _ => {
                let light = |&[c, m, y, k]: &[u8; 4]| ((255 - mix(c, m, y)) * (255 - u32::from(k)) / 255) as u8;
                self.data.as_chunks::<4>().0.iter().map(light).collect()
            }
        };
        Self { data, channels: 1, space: "DeviceGray".into(), ..self }
    }

    pub fn to_jpeg(&self, quality: u8) -> Option<Vec<u8>> {
        let mut bytes = Vec::new();
        let mut encoder = Encoder::new(&mut bytes, quality);
        encoder.set_optimized_huffman_tables(true);
        encoder.set_sampling_factor(if quality < 88 { SamplingFactor::F_2_2 } else { SamplingFactor::F_1_1 });
        let (width, height) = (u16::try_from(self.width).ok()?, u16::try_from(self.height).ok()?);
        match self.channels {
            1 => encoder.encode(&self.data, width, height, ColorType::Luma),
            3 => encoder.encode(&self.data, width, height, ColorType::Rgb),
            // The encoder flips CMYK the way image editors do, a PDF wants the values as they are.
            _ => {
                let flipped: Vec<u8> = self.data.iter().map(|value| 255 - value).collect();
                encoder.encode(&flipped, width, height, ColorType::CmykAsYcck)
            }
        }
        .ok()?;
        Some(bytes)
    }
}

fn scale<P>(data: Vec<u8>, from: (usize, usize), to: (usize, usize)) -> Option<Vec<u8>>
where
    P: Pixel<Subpixel = u8> + 'static,
{
    let image = ImageBuffer::<P, Vec<u8>>::from_raw(from.0 as u32, from.1 as u32, data)?;
    Some(resize(&image, to.0 as u32, to.1 as u32, FilterType::Triangle).into_raw())
}
