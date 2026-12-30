use lopdf::{Dictionary, Document, Object, ObjectId, Stream, dictionary};
use serde::Deserialize;
use serde_json::json;

use crate::error::Result;
use crate::job::{Job, Reply};
use crate::pdf::frame::{Frame, Matrix, chain, numbers};
use crate::pdf::{self, MAX_STREAM, Pdf, annots, save};

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct Options {
    per_sheet: usize,
    page: String,
    gap: f64,
    border: bool,
}

#[derive(Clone, Copy)]
struct Sheet {
    width: f64,
    height: f64,
    columns: usize,
    rows: usize,
    gap: f64,
}

pub fn run(job: &Job) -> Result<Reply> {
    let options: Options = job.options()?;
    let input = job.input()?;
    let mut pdf = pdf::open(input)?;
    let frames: Vec<Frame> = pdf.pages.iter().map(|&page| Frame::of(&pdf.doc, page)).collect();
    let sheet = best_sheet(&options, &frames);
    let mut sheets = Vec::new();
    for (pages, frames) in pdf.pages.chunks(options.per_sheet).zip(frames.chunks(options.per_sheet)) {
        sheets.push(fill(&mut pdf.doc, pages, frames, sheet, options.border)?);
    }
    let meta = json!({ "pages": sheets.len(), "sourcePages": pdf.pages.len(), "wasLocked": pdf.was_locked });
    let bytes = save::to_bytes(&mut finish(pdf, &sheets)?)?;
    Reply::file(&job.out_dir, format!("{}-{}-up.pdf", input.stem(), options.per_sheet), &bytes, meta)
}

/// Upright or sideways, whichever shows the pages larger.
fn best_sheet(options: &Options, frames: &[Frame]) -> Sheet {
    let (short, long) = if options.page == "letter" { (612.0, 792.0) } else { (595.28, 841.89) };
    let total = options.per_sheet;
    let grids = (1..=total).filter(|columns| total.is_multiple_of(*columns)).map(|columns| (columns, total / columns));
    let sheets = grids.flat_map(|(columns, rows)| {
        [(short, long), (long, short)].map(|(width, height)| Sheet { width, height, columns, rows, gap: options.gap })
    });
    let score = |sheet: &Sheet| frames.iter().map(|&frame| sheet.scale(frame)).sum::<f64>();
    let better = |best: Sheet, next: Sheet| if score(&next) > score(&best) + 1e-6 { next } else { best };
    let start = Sheet { width: short, height: long, columns: 1, rows: total, gap: options.gap };
    sheets.fold(start, better)
}

impl Sheet {
    fn cell(&self) -> (f64, f64) {
        let side = |length: f64, count: usize| (length - self.gap * (count + 1) as f64) / count as f64;
        (side(self.width, self.columns), side(self.height, self.rows))
    }

    fn scale(&self, frame: Frame) -> f64 {
        let ((cell_w, cell_h), (w, h)) = (self.cell(), frame.size());
        (cell_w / w).min(cell_h / h)
    }

    /// Where the page goes: left, bottom, width, height.
    fn place(&self, slot: usize, frame: Frame) -> [f64; 4] {
        let ((cell_w, cell_h), (w, h), scale) = (self.cell(), frame.size(), self.scale(frame));
        let (column, row) = ((slot % self.columns) as f64, (slot / self.columns) as f64);
        let x = self.gap + column * (cell_w + self.gap) + (cell_w - w * scale) / 2.0;
        let top = self.height - self.gap - row * (cell_h + self.gap) - (cell_h - h * scale) / 2.0;
        [x, top - h * scale, w * scale, h * scale]
    }
}

fn fill(doc: &mut Document, pages: &[ObjectId], frames: &[Frame], sheet: Sheet, border: bool) -> Result<ObjectId> {
    let (mut drawing, mut forms) = (String::new(), Dictionary::new());
    for (slot, (&page, &frame)) in pages.iter().zip(frames).enumerate() {
        let area = sheet.place(slot, frame);
        let scale = sheet.scale(frame);
        let place: Matrix = chain(frame.inverse(), [scale, 0.0, 0.0, scale, area[0], area[1]]);
        let name = format!("Page{slot}");
        drawing += &format!("q {} cm /{name} Do Q\n", numbers(&place));
        if border {
            drawing += &format!("q 0.5 w 0.7 G {} re S Q\n", numbers(&area));
        }
        forms.set(name, page_form(doc, page, frame)?);
    }
    let content = doc.try_add_object(Stream::new(Dictionary::new(), drawing.into_bytes()))?;
    let sides: Vec<Object> = [0.0, 0.0, sheet.width, sheet.height].map(Object::from).to_vec();
    Ok(doc.try_add_object(dictionary! {
        "Type" => "Page", "MediaBox" => sides, "Contents" => content,
        "Resources" => dictionary! { "XObject" => forms },
    })?)
}

/// The page as one drawing: its content, then its filled fields, stamps and notes.
fn page_form(doc: &mut Document, page: ObjectId, frame: Frame) -> Result<ObjectId> {
    let dict = doc.get_dictionary(page)?;
    let sides: Vec<Object> = [frame.x, frame.y, frame.x + frame.w, frame.y + frame.h].map(Object::from).to_vec();
    let mut form = dictionary! { "Type" => "XObject", "Subtype" => "Form", "BBox" => sides };
    for key in [&b"Resources"[..], b"Group"] {
        if let Ok(value) = dict.get(key) {
            form.set(key, value.clone());
        }
    }
    let mut stream = Stream::new(form, doc.get_page_content_with_limit(page, MAX_STREAM)?);
    stream.compress()?;
    let content = doc.try_add_object(stream)?;
    let looks = annots::looks(doc, page);
    if looks.is_empty() {
        return Ok(content);
    }
    let sides: Vec<Object> = [frame.x, frame.y, frame.x + frame.w, frame.y + frame.h].map(Object::from).to_vec();
    let (mut drawing, mut forms) = ("/Content Do\n".to_owned(), dictionary! { "Content" => content });
    for (index, look) in looks.iter().enumerate() {
        drawing += &format!("q {} cm /Note{index} Do Q\n", numbers(&look.matrix));
        forms.set(format!("Note{index}"), look.form);
        doc.get_object_mut(look.form)?.as_stream_mut()?.dict.set("Subtype", "Form");
    }
    let form = dictionary! {
        "Type" => "XObject", "Subtype" => "Form", "BBox" => sides,
        "Resources" => dictionary! { "XObject" => forms },
    };
    Ok(doc.try_add_object(Stream::new(form, drawing.into_bytes()))?)
}

/// Swaps the pages. What refers to the old ones, such as bookmarks and form fields, goes.
fn finish(mut pdf: Pdf, sheets: &[ObjectId]) -> Result<Document> {
    let old = std::mem::take(pdf.doc.catalog_mut()?);
    let root = old.get(b"Pages")?.as_reference()?;
    let catalog = pdf.doc.catalog_mut()?;
    for key in [&b"Type"[..], b"Pages", b"OCProperties", b"Lang"] {
        if let Ok(value) = old.get(key) {
            catalog.set(key, value.clone());
        }
    }
    pdf.set_pages(root, sheets)?;
    Ok(pdf.doc)
}
