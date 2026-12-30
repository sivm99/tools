use std::collections::HashMap;

use lopdf::content::Content;
use lopdf::{Dictionary, Document, Object, ObjectId};

use crate::pdf::annots::form_matrix;
use crate::pdf::dests::dict;
use crate::pdf::frame::{Frame, IDENTITY, Matrix, chain};

const MAX_DEPTH: usize = 12;
const MAX_CONTENT: usize = 64 * 1024 * 1024;
/// Forms can draw forms that draw forms. This ends files made to never finish.
const MAX_STEPS: usize = 20_000_000;

/// The largest size, in points, at which each picture is drawn.
pub struct Usage {
    drawn: HashMap<ObjectId, (f64, f64)>,
    largest_page: f64,
    steps: usize,
}

impl Usage {
    pub fn of(doc: &Document, pages: &[ObjectId]) -> Self {
        let mut usage = Self { drawn: HashMap::new(), largest_page: 1.0, steps: 0 };
        for &page in pages {
            let frame = Frame::of(doc, page);
            let Ok(dict_) = doc.get_dictionary(page) else { continue };
            let unit = dict_.get_deref(b"UserUnit", doc).and_then(Object::as_float_f64).unwrap_or(1.0).max(1.0);
            usage.largest_page = usage.largest_page.max(frame.w.max(frame.h) * unit);
            let start = chain(IDENTITY, [unit, 0.0, 0.0, unit, 0.0, 0.0]);
            let content = doc.get_page_content_with_limit(page, MAX_CONTENT).unwrap_or_default();
            if let Some(resources) = dict(doc, dict_, b"Resources") {
                usage.walk(doc, &content, resources, start, 0);
            }
        }
        usage
    }

    /// Pictures not found in the pages' content, such as those in patterns, count as page-sized.
    pub fn size(&self, image: ObjectId) -> (f64, f64) {
        let whole = (self.largest_page, self.largest_page);
        if self.steps > MAX_STEPS { whole } else { self.drawn.get(&image).copied().unwrap_or(whole) }
    }

    fn walk(&mut self, doc: &Document, content: &[u8], resources: &Dictionary, start: Matrix, depth: usize) {
        let (mut matrix, mut saved) = (start, Vec::new());
        for operation in Content::decode_iter(content).map_while(Result::ok) {
            self.steps += 1;
            if self.steps > MAX_STEPS {
                return;
            }
            match operation.operator.as_str() {
                "q" => saved.push(matrix),
                "Q" => matrix = saved.pop().unwrap_or(matrix),
                "cm" => {
                    let numbers: Vec<f64> = operation.operands.iter().filter_map(|n| n.as_float_f64().ok()).collect();
                    if let Ok(step) = numbers.try_into() {
                        matrix = chain(step, matrix);
                    }
                }
                "Do" => {
                    if let Some(name) = operation.operands.first().and_then(|name| name.as_name().ok()) {
                        self.draw(doc, name, resources, matrix, depth);
                    }
                }
                _ => {}
            }
        }
    }

    fn draw(&mut self, doc: &Document, name: &[u8], resources: &Dictionary, matrix: Matrix, depth: usize) {
        let Some(object) = dict(doc, resources, b"XObject").and_then(|list| list.get(name).ok()) else { return };
        let Ok((Some(id), Object::Stream(stream))) = doc.dereference(object) else { return };
        let [a, b, c, d, ..] = matrix;
        match stream.dict.get(b"Subtype").and_then(Object::as_name) {
            Ok(b"Image") => {
                let size = self.drawn.entry(id).or_default();
                *size = (size.0.max(a.hypot(b)), size.1.max(c.hypot(d)));
            }
            Ok(b"Form") if depth < MAX_DEPTH => {
                let content = stream.get_plain_content_with_limit(MAX_CONTENT).unwrap_or_default();
                // Unpacking costs time too, even when nothing useful is inside.
                self.steps += content.len() / 64;
                let own = dict(doc, &stream.dict, b"Resources").unwrap_or(resources);
                self.walk(doc, &content, own, chain(form_matrix(doc, &stream.dict), matrix), depth + 1);
            }
            _ => {}
        }
    }
}
