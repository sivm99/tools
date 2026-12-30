use lopdf::Object;
use serde::Deserialize;
use serde_json::json;

use crate::error::{Error, Result};
use crate::job::{Job, Reply};
use crate::pdf::frame::{Frame, apply};
use crate::pdf::{self, pages};

/// Percent of each side of the page as people see it.
#[derive(Deserialize)]
struct Options {
    top: f64,
    right: f64,
    bottom: f64,
    left: f64,
    pages: String,
}

pub fn run(job: &Job) -> Result<Reply> {
    let options: Options = job.options()?;
    let mut pdf = pdf::open(job.input()?)?;
    let chosen = pages::select(&options.pages, pdf.pages.len())?;
    for &index in &chosen {
        let page = pdf.pages[index];
        let area: Vec<Object> = area(&options, Frame::of(&pdf.doc, page))?.map(Object::from).to_vec();
        pdf.doc.get_dictionary_mut(page)?.set("CropBox", area);
    }
    pdf.reply(job, "cropped", json!({ "changed": chosen.len() }))
}

fn area(options: &Options, frame: Frame) -> Result<[f64; 4]> {
    let (w, h) = frame.size();
    let low = (w * options.left / 100.0, h * options.bottom / 100.0);
    let high = (w - w * options.right / 100.0, h - h * options.top / 100.0);
    if high.0 - low.0 < 1.0 || high.1 - low.1 < 1.0 {
        return Err(Error::invalid("That would cut away the whole page"));
    }
    let ((ax, ay), (bx, by)) = (apply(frame.matrix(), low), apply(frame.matrix(), high));
    Ok([ax.min(bx), ay.min(by), ax.max(bx), ay.max(by)])
}
