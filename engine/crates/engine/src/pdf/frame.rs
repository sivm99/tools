use lopdf::{Dictionary, Document, Object, ObjectId};

/// `[a b c d e f]`: x' = ax + cy + e, y' = bx + dy + f
pub type Matrix = [f64; 6];

pub const IDENTITY: Matrix = [1.0, 0.0, 0.0, 1.0, 0.0, 0.0];

/// First `first`, then `then`.
pub fn chain(first: Matrix, then: Matrix) -> Matrix {
    let [a, b, c, d, e, f] = first;
    let (x, y) = apply(then, (e, f));
    [
        a * then[0] + b * then[2],
        a * then[1] + b * then[3],
        c * then[0] + d * then[2],
        c * then[1] + d * then[3],
        x,
        y,
    ]
}

pub fn apply(m: Matrix, (x, y): (f64, f64)) -> (f64, f64) {
    (m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5])
}

/// Numbers for a content stream, short and never in exponent form.
pub fn numbers(values: &[f64]) -> String {
    let short = |value: &f64| {
        let text = format!("{value:.4}");
        let text = text.trim_end_matches('0').trim_end_matches('.');
        if text == "-0" { "0".to_owned() } else { text.to_owned() }
    };
    values.iter().map(short).collect::<Vec<_>>().join(" ")
}

/// The part of a page people see, and how it is turned.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Frame {
    pub x: f64,
    pub y: f64,
    pub w: f64,
    pub h: f64,
    /// Clockwise: 0, 90, 180 or 270.
    pub rotate: i64,
}

impl Frame {
    pub fn of(doc: &Document, page: ObjectId) -> Self {
        let empty = Dictionary::new();
        let page = doc.get_dictionary(page).unwrap_or(&empty);
        let media = rect(doc, page, b"MediaBox").filter(is_usable).unwrap_or([0.0, 0.0, 612.0, 792.0]);
        let [x0, y0, x1, y1] = rect(doc, page, b"CropBox")
            .map(|[x0, y0, x1, y1]| [x0.max(media[0]), y0.max(media[1]), x1.min(media[2]), y1.min(media[3])])
            .filter(is_usable)
            .unwrap_or(media);
        let turn = page.get_deref(b"Rotate", doc).and_then(Object::as_float_f64).unwrap_or(0.0);
        let rotate = ((turn / 90.0).round() as i64).rem_euclid(4) * 90;
        Self { x: x0, y: y0, w: x1 - x0, h: y1 - y0, rotate }
    }

    /// Width and height as seen.
    pub fn size(&self) -> (f64, f64) {
        if self.rotate % 180 == 0 { (self.w, self.h) } else { (self.h, self.w) }
    }

    /// From the page as seen (origin bottom left) to the page's own coordinates.
    pub fn matrix(&self) -> Matrix {
        let Self { x, y, w, h, rotate } = *self;
        match rotate {
            90 => [0.0, 1.0, -1.0, 0.0, x + w, y],
            180 => [-1.0, 0.0, 0.0, -1.0, x + w, y + h],
            270 => [0.0, -1.0, 1.0, 0.0, x, y + h],
            _ => [1.0, 0.0, 0.0, 1.0, x, y],
        }
    }

    /// The opposite of [`Frame::matrix`].
    pub fn inverse(&self) -> Matrix {
        let Self { x, y, w, h, rotate } = *self;
        match rotate {
            90 => [0.0, -1.0, 1.0, 0.0, -y, x + w],
            180 => [-1.0, 0.0, 0.0, -1.0, x + w, y + h],
            270 => [0.0, 1.0, -1.0, 0.0, y + h, -x],
            _ => [1.0, 0.0, 0.0, 1.0, -x, -y],
        }
    }
}

/// A rectangle with its corners in order.
pub fn rect(doc: &Document, dict: &Dictionary, key: &[u8]) -> Option<[f64; 4]> {
    let values = floats(doc, dict, key)?;
    let [a, b, c, d] = values.try_into().ok()?;
    Some([a.min(c), b.min(d), a.max(c), b.max(d)])
}

pub fn floats(doc: &Document, dict: &Dictionary, key: &[u8]) -> Option<Vec<f64>> {
    let list = dict.get_deref(key, doc).and_then(Object::as_array).ok()?;
    let number = |value: &Object| doc.dereference(value).ok()?.1.as_float_f64().ok().filter(|value| value.is_finite());
    list.iter().map(number).collect()
}

fn is_usable([x0, y0, x1, y1]: &[f64; 4]) -> bool {
    let side = 1.0..200_000.0;
    side.contains(&(x1 - x0)) && side.contains(&(y1 - y0)) && x0.abs() < 1e7 && y0.abs() < 1e7
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn matrix_and_inverse_cancel_out() {
        for rotate in [0, 90, 180, 270] {
            let frame = Frame { x: 10.0, y: 20.0, w: 300.0, h: 500.0, rotate };
            assert_eq!(chain(frame.matrix(), frame.inverse()), IDENTITY, "{rotate}");
        }
        let turned = Frame { x: 0.0, y: 0.0, w: 300.0, h: 500.0, rotate: 90 };
        assert_eq!(apply(turned.matrix(), (0.0, 0.0)), (300.0, 0.0));
    }

    #[test]
    fn writes_plain_numbers() {
        assert_eq!(numbers(&[1.0, 0.5, -0.00001, 1e-9, 123456.789]), "1 0.5 0 0 123456.789");
    }
}
