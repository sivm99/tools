use hayro::hayro_interpret::{Context, InterpreterCache, InterpreterSettings, TransformExt, interpret_page};
use hayro::hayro_syntax::page::Page;
use hayro::kurbo::Rect;
use rayon::prelude::*;
use serde::Deserialize;
use serde_json::json;

use crate::error::Result;
use crate::job::{Job, Reply};
use crate::pdf::pages::select;
use crate::view;

mod bidi;
mod glyphs;
mod layout;

use glyphs::Collector;

/// Fewer characters per page than this means the pages are pictures.
const SCANNED_BELOW: usize = 5;

#[derive(Deserialize)]
struct Options {
    pages: String,
}

pub fn run(job: &Job) -> Result<Reply> {
    let input = job.input()?;
    let options: Options = job.options()?;
    let pdf = view::open(input)?;
    let pages = select(&options.pages, pdf.pages().len())?;
    let all = pdf.pages();
    let texts: Vec<String> = view::pool(8)?.install(|| {
        pages.par_iter().map_init(InterpreterCache::new, |cache, &page| page_text(&all[page], cache)).collect()
    });
    let words: usize = texts.iter().map(|text| text.split_whitespace().count()).sum();
    let characters: usize = texts.iter().map(|text| text.chars().filter(|char| *char != '\n').count()).sum();
    let mut meta = json!({ "pages": pages.len(), "words": words, "characters": characters });
    if characters < SCANNED_BELOW * pages.len() {
        meta["scanned"] = true.into();
    }
    let text = texts.join("\n\u{c}\n");
    Reply::file(&job.out_dir, format!("{}.txt", input.stem()), text.as_bytes(), meta)
}

fn page_text<'a>(page: &'a Page<'a>, cache: &InterpreterCache<'a>) -> String {
    let (width, height) = page.render_dimensions();
    let area = Rect::new(0.0, 0.0, f64::from(width), f64::from(height));
    let start = page.initial_transform(true).to_kurbo();
    let mut context = Context::new(start, area, cache, page.xref(), InterpreterSettings::default());
    let mut collector = Collector::new(area);
    interpret_page(page, &mut context, &mut collector);
    layout::text(collector.spans)
}

#[cfg(test)]
mod tests;
