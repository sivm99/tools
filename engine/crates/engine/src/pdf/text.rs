use lopdf::{Dictionary, dictionary};

use crate::error::{Error, Result};

/// Height of capitals, as a part of the font size.
pub const CAP_HEIGHT: f64 = 0.718;

const PUNCTUATION: [(char, u8); 27] = [
    ('€', 0x80), ('‚', 0x82), ('ƒ', 0x83), ('„', 0x84), ('…', 0x85), ('†', 0x86), ('‡', 0x87), ('ˆ', 0x88),
    ('‰', 0x89), ('Š', 0x8a), ('‹', 0x8b), ('Œ', 0x8c), ('Ž', 0x8e), ('‘', 0x91), ('’', 0x92), ('“', 0x93),
    ('”', 0x94), ('•', 0x95), ('–', 0x96), ('—', 0x97), ('˜', 0x98), ('™', 0x99), ('š', 0x9a), ('›', 0x9b),
    ('œ', 0x9c), ('ž', 0x9e), ('Ÿ', 0x9f),
];

/// Helvetica advance widths for bytes 32 to 255, in thousandths of the font size.
const WIDTHS: [u16; 224] = [
    278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278,
    556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556,
    1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778,
    667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556,
    333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556,
    556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584, 350,
    556, 350, 222, 556, 333, 1000, 556, 556, 333, 1000, 667, 333, 1000, 350, 611, 350,
    350, 222, 222, 333, 333, 350, 556, 1000, 333, 1000, 500, 333, 944, 350, 500, 667,
    278, 333, 556, 556, 556, 556, 260, 556, 333, 737, 370, 556, 584, 333, 737, 333,
    400, 584, 333, 333, 333, 556, 537, 278, 333, 333, 365, 556, 834, 834, 834, 611,
    667, 667, 667, 667, 667, 667, 1000, 722, 667, 667, 667, 667, 278, 278, 278, 278,
    722, 722, 778, 778, 778, 778, 778, 584, 778, 722, 722, 722, 722, 667, 667, 611,
    556, 556, 556, 556, 556, 556, 889, 500, 556, 556, 556, 556, 278, 278, 278, 278,
    556, 556, 556, 556, 556, 556, 556, 584, 611, 556, 556, 556, 556, 500, 556, 500,
];

/// Helvetica, which every PDF reader brings along.
pub fn font() -> Dictionary {
    dictionary! {
        "Type" => "Font", "Subtype" => "Type1", "BaseFont" => "Helvetica", "Encoding" => "WinAnsiEncoding",
    }
}

/// Text ready to be drawn with [`font`].
pub struct Line {
    bytes: Vec<u8>,
}

impl Line {
    pub fn new(text: &str) -> Result<Self> {
        let bytes = text.chars().map(byte).collect::<Option<_>>().ok_or_else(|| {
            Error::invalid("Only Latin letters, numbers and common signs work here. Other scripts and emoji don't yet.")
        })?;
        Ok(Self { bytes })
    }

    pub fn width(&self, size: f64) -> f64 {
        self.bytes.iter().map(|&byte| f64::from(WIDTHS[usize::from(byte) - 32])).sum::<f64>() * size / 1000.0
    }

    /// The text as a PDF string.
    pub fn hex(&self) -> String {
        let digits: String = self.bytes.iter().map(|byte| format!("{byte:02x}")).collect();
        format!("<{digits}>")
    }
}

fn byte(letter: char) -> Option<u8> {
    match letter {
        ' '..='~' | '\u{a0}'..='ÿ' => u8::try_from(u32::from(letter)).ok(),
        '\t' | '\n' | '\r' => Some(b' '),
        _ => PUNCTUATION.iter().find(|(sign, _)| *sign == letter).map(|&(_, byte)| byte),
    }
}

/// `#e5484d` as three numbers for a content stream.
pub fn color(hex: &str) -> String {
    let value = u32::from_str_radix(hex.trim_start_matches('#'), 16).unwrap_or(0);
    let part = |shift: u32| f64::from(value >> shift & 0xff) / 255.0;
    super::frame::numbers(&[part(16), part(8), part(0)])
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn measures_and_encodes() {
        assert_eq!(Line::new("Page 3").unwrap().width(1000.0), 667.0 + 556.0 * 3.0 + 278.0 + 556.0);
        assert_eq!(Line::new("é€").unwrap().hex(), "<e980>");
        assert_eq!(color("#ff0000"), "1 0 0");
    }

    #[test]
    fn refuses_what_it_cannot_draw() {
        assert_eq!(Line::new("गोपनीय").err().unwrap().code, "invalid");
    }
}
