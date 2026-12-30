use serde::Deserialize;
use serde_json::json;

use crate::error::{Error, Result};
use crate::job::{Job, Reply};
use crate::pdf::content::{Layer, add_resource};
use crate::pdf::frame::{Frame, chain, numbers};
use crate::pdf::text::{CAP_HEIGHT, Line, color, font};
use crate::pdf::{self, pages};

#[derive(Deserialize)]
struct Options {
    position: String,
    format: Format,
    start: usize,
    size: f64,
    margin: f64,
    color: String,
    pages: String,
}

#[derive(Deserialize, Clone, Copy)]
#[serde(rename_all = "kebab-case")]
enum Format {
    N,
    NOfTotal,
    PageN,
}

/// The first chosen page gets `start`, the ones after it count on.
pub fn run(job: &Job) -> Result<Reply> {
    let options: Options = job.options()?;
    let mut pdf = pdf::open(job.input()?)?;
    let chosen = pages::select(&options.pages, pdf.pages.len())?;
    let last = options.start + chosen.len().saturating_sub(1);
    let font = pdf.doc.try_add_object(font())?;
    let mut layer = Layer::new(&mut pdf.doc);
    for (number, &index) in (options.start..).zip(&chosen) {
        let page = pdf.pages[index];
        let line = Line::new(&label(options.format, number, last))?;
        let font = add_resource(layer.doc, page, "Font", font)?;
        let place = place(&options, &line, Frame::of(layer.doc, page))?;
        let style = format!("{} rg BT /{font} {} Tf", color(&options.color), numbers(&[options.size]));
        layer.draw(page, &format!("{style} {place} Tm {} Tj ET", line.hex()))?;
    }
    pdf.reply(job, "numbered", json!({ "changed": chosen.len(), "first": options.start, "last": last }))
}

fn label(format: Format, number: usize, last: usize) -> String {
    match format {
        Format::N => number.to_string(),
        Format::NOfTotal => format!("{number} of {last}"),
        Format::PageN => format!("Page {number}"),
    }
}

fn place(options: &Options, line: &Line, frame: Frame) -> Result<String> {
    let ((w, h), margin) = (frame.size(), options.margin);
    let free = w - line.width(options.size);
    let mut letters = options.position.chars();
    let y = match letters.next() {
        Some('t') => h - margin - options.size * CAP_HEIGHT,
        Some('b') => margin,
        _ => return Err(Error::invalid("Pick a place for the numbers")),
    };
    let x = match letters.next() {
        Some('l') => margin,
        Some('r') => free - margin,
        _ => free / 2.0,
    };
    Ok(numbers(&chain([1.0, 0.0, 0.0, 1.0, x, y], frame.matrix())))
}
