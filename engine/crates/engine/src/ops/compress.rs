use serde::Deserialize;
use serde_json::json;

use crate::error::Result;
use crate::job::{Job, Reply};
use crate::pdf::images::{Settings, shrink};
use crate::pdf::{self, dedupe, save};

#[derive(Deserialize)]
struct Options {
    dpi: f64,
    quality: u8,
    grayscale: bool,
}

pub fn run(job: &Job) -> Result<Reply> {
    let Options { dpi, quality, grayscale } = job.options()?;
    let input = job.input()?;
    let mut pdf = pdf::open(input)?;
    let before = pdf.bytes_in;
    pdf.drop_app_data();
    save::tidy(&mut pdf.doc);
    pdf.pages = pdf.doc.page_iter().collect();
    dedupe::merge_equal_streams(&mut pdf.doc);
    let images = shrink(&mut pdf.doc, &pdf.pages, &Settings { dpi, quality, grayscale });
    dedupe::repack(&mut pdf.doc);
    dedupe::merge_equal_streams(&mut pdf.doc);
    let mut bytes = save::to_bytes(&mut pdf.doc)?;
    let mut images = images;
    if bytes.len() >= before && !pdf.was_locked {
        bytes = std::fs::read(&input.path)?;
        images = 0;
    }
    let after = bytes.len();
    let facts = json!({ "before": before, "after": after, "saved": before.saturating_sub(after), "images": images });
    Reply::file(&job.out_dir, format!("{}-compressed.pdf", input.stem()), &bytes, pdf::with(pdf.meta(), facts))
}
