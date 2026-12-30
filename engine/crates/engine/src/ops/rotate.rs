use serde::Deserialize;
use serde_json::json;

use crate::error::Result;
use crate::job::{Job, Reply};
use crate::pdf::frame::Frame;
use crate::pdf::{self, pages};

#[derive(Deserialize)]
struct Options {
    angle: i64,
    pages: String,
}

pub fn run(job: &Job) -> Result<Reply> {
    let options: Options = job.options()?;
    let mut pdf = pdf::open(job.input()?)?;
    let chosen = pages::select(&options.pages, pdf.pages.len())?;
    for &index in &chosen {
        let page = pdf.pages[index];
        let rotate = (Frame::of(&pdf.doc, page).rotate + options.angle).rem_euclid(360);
        pdf.doc.get_dictionary_mut(page)?.set("Rotate", rotate);
    }
    pdf.reply(job, "rotated", json!({ "changed": chosen.len() }))
}
