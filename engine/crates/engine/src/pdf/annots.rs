use lopdf::{Dictionary, Document, Object, ObjectId};

use super::dests::{annotations, dict};
use super::frame::{IDENTITY, Matrix, apply, floats, rect};

const HIDDEN: i64 = 0b10_0010;

/// The look of a filled field, stamp or note: a form object and where on the page it goes.
pub struct Look {
    pub form: ObjectId,
    pub matrix: Matrix,
}

pub fn looks(doc: &Document, page: ObjectId) -> Vec<Look> {
    annotations(doc, page).iter().filter(|note| !note.is(b"Popup")).filter_map(|note| look(doc, &note.dict)).collect()
}

fn look(doc: &Document, note: &Dictionary) -> Option<Look> {
    let flags = note.get_deref(b"F", doc).and_then(Object::as_i64).unwrap_or(0);
    if flags & HIDDEN != 0 {
        return None;
    }
    let normal = dict(doc, note, b"AP")?.get(b"N").ok()?;
    let form = match doc.dereference(normal).ok()? {
        (Some(id), Object::Stream(_)) => id,
        (_, Object::Dictionary(states)) => {
            let state = note.get_deref(b"AS", doc).and_then(Object::as_name).ok()?;
            doc.dereference(states.get(state).ok()?).ok()?.0?
        }
        _ => return None,
    };
    let stream = doc.get_object(form).and_then(Object::as_stream).ok()?;
    let bounds = turned_bounds(rect(doc, &stream.dict, b"BBox")?, form_matrix(doc, &stream.dict));
    Some(Look { form, matrix: fit(bounds, rect(doc, note, b"Rect")?)? })
}

pub fn form_matrix(doc: &Document, form: &Dictionary) -> Matrix {
    floats(doc, form, b"Matrix").and_then(|values| values.try_into().ok()).unwrap_or(IDENTITY)
}

fn turned_bounds([x0, y0, x1, y1]: [f64; 4], matrix: Matrix) -> [f64; 4] {
    let corners = [(x0, y0), (x1, y0), (x0, y1), (x1, y1)].map(|corner| apply(matrix, corner));
    let start = [f64::MAX, f64::MAX, f64::MIN, f64::MIN];
    corners.iter().fold(start, |[a, b, c, d], &(x, y)| [a.min(x), b.min(y), c.max(x), d.max(y)])
}

fn fit(from: [f64; 4], to: [f64; 4]) -> Option<Matrix> {
    let (w, h) = (from[2] - from[0], from[3] - from[1]);
    if w <= 0.0 || h <= 0.0 {
        return None;
    }
    let (sx, sy) = ((to[2] - to[0]) / w, (to[3] - to[1]) / h);
    Some([sx, 0.0, 0.0, sy, to[0] - from[0] * sx, to[1] - from[1] * sy])
}
