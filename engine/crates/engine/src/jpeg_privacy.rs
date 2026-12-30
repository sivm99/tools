//! Photos carry where and when they were taken. None of it belongs in a PDF people send on.

const START: [u8; 2] = [0xff, 0xd8];
const END: [u8; 2] = [0xff, 0xd9];
const SCAN: u8 = 0xda;

/// The same picture without EXIF, XMP, comments, or the extra pictures phones append.
/// None when the file isn't laid out as a JPEG should be.
pub fn strip(bytes: &[u8]) -> Option<Vec<u8>> {
    let mut rest = bytes.strip_prefix(&START)?;
    let mut out = Vec::with_capacity(bytes.len());
    out.extend(START);
    loop {
        rest = rest.strip_prefix(&[0xff])?;
        while let Some(after) = rest.strip_prefix(&[0xff]) {
            rest = after;
        }
        let (&marker, after) = rest.split_first()?;
        if marker == END[1] {
            out.extend(END);
            return Some(out);
        }
        let length = usize::from(u16::from_be_bytes([*after.first()?, *after.get(1)?]));
        let segment = after.get(..length).filter(|_| length >= 2)?;
        rest = &after[length..];
        if is_picture(marker, &segment[2..]) {
            out.extend([0xff, marker]);
            out.extend(segment);
        }
        if marker == SCAN {
            let end = scan_length(rest);
            out.extend(&rest[..end]);
            rest = &rest[end..];
            if rest.is_empty() {
                out.extend(END);
                return Some(out);
            }
        }
    }
}

/// Tables and pixels, the pixel format (JFIF, Adobe) and the colour profile.
fn is_picture(marker: u8, content: &[u8]) -> bool {
    match marker {
        0xe0 => content.starts_with(b"JFIF\0"),
        0xe2 => content.starts_with(b"ICC_PROFILE\0"),
        0xee => content.starts_with(b"Adobe"),
        0xe1..=0xef | 0xfe => false,
        _ => true,
    }
}

/// Up to the next real marker: `ff 00` is data, `ff d0`-`ff d7` only restart the decoder.
fn scan_length(data: &[u8]) -> usize {
    data.windows(2)
        .position(|pair| pair[0] == 0xff && !matches!(pair[1], 0 | 0xd0..=0xd7 | 0xff))
        .unwrap_or(data.len())
}

#[cfg(test)]
mod tests {
    use image::codecs::jpeg::JpegEncoder;
    use image::{ImageFormat, RgbImage};

    use super::*;

    fn photo() -> Vec<u8> {
        let mut bytes = vec![];
        let picture = RgbImage::from_fn(40, 30, |x, y| image::Rgb([x as u8 * 6, y as u8 * 8, (x * y) as u8]));
        picture.write_with_encoder(JpegEncoder::new_with_quality(&mut bytes, 90)).unwrap();
        bytes
    }

    fn with_segment(bytes: &[u8], marker: u8, content: &[u8]) -> Vec<u8> {
        let length = (content.len() as u16 + 2).to_be_bytes();
        [&bytes[..2], &[0xff, marker], &length, content, &bytes[2..]].concat()
    }

    fn holds(bytes: &[u8], text: &[u8]) -> bool {
        bytes.windows(text.len()).any(|window| window == text)
    }

    #[test]
    fn removes_what_tells_on_people_and_keeps_the_pixels() {
        let plain = photo();
        let mut file = with_segment(&plain, 0xe1, b"Exif\0\0SECRET-GPS");
        file = with_segment(&file, 0xfe, b"SECRET-NOTE");
        file = with_segment(&file, 0xe2, b"MPF\0SECRET-MPF");
        file = with_segment(&file, 0xe2, b"ICC_PROFILE\0colours");
        file.extend(b"SECRET-TRAILER");

        let clean = strip(&file).unwrap();
        assert!(!holds(&clean, b"SECRET"));
        assert!(holds(&clean, b"ICC_PROFILE\0colours"));
        let pixels = |bytes: &[u8]| image::load_from_memory_with_format(bytes, ImageFormat::Jpeg).unwrap().into_rgb8();
        assert_eq!(pixels(&clean), pixels(&plain));
    }

    #[test]
    fn a_cut_off_photo_still_ends_properly() {
        let plain = photo();
        assert!(strip(&plain[..plain.len() - 10]).unwrap().ends_with(&END));
    }

    #[test]
    fn refuses_what_is_not_a_jpeg() {
        assert!(strip(b"").is_none());
        assert!(strip(b"\xff\xd8\xff\xe1\xff\xff").is_none());
        assert!(strip(b"\xff\xd8\xff\xe1\0\0").is_none());
    }
}
