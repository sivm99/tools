use lopdf::{Dictionary, Object, dictionary};
use serde::Deserialize;
use serde_json::json;

use crate::error::{Error, Result};
use crate::job::{Job, Reply};
use crate::pdf::assemble::{Assembler, Source};
use crate::pdf::frame::Frame;
use crate::pdf::{self, pages, save};

#[derive(Deserialize)]
struct Options {
    pages: String,
}

#[derive(Debug, PartialEq)]
enum Slot {
    Page { index: usize, turn: i64 },
    Blank,
}

pub fn run(job: &Job) -> Result<Reply> {
    let options: Options = job.options()?;
    let input = job.input()?;
    let pdf = pdf::open(input)?;
    let slots = slots(&options.pages, pdf.pages.len())?;
    if slots.is_empty() {
        return pdf.reply(job, "organized", json!({}));
    }
    let source = Source::new(pdf)?;
    let mut result = Assembler::new();
    let order: Vec<usize> = slots.iter().filter_map(Slot::index).collect();
    result.outline = result.add(&source, &order)?;
    result.keep_info(&source)?;
    arrange(&mut result, &source, &slots)?;
    let bytes = save::to_bytes(&mut result.finish()?)?;
    let meta = json!({ "pages": slots.len(), "wasLocked": source.pdf.was_locked });
    Reply::file(&job.out_dir, format!("{}-organized.pdf", input.stem()), &bytes, meta)
}

impl Slot {
    fn index(&self) -> Option<usize> {
        if let Self::Page { index, .. } = self { Some(*index) } else { None }
    }
}

fn slots(spec: &str, total: usize) -> Result<Vec<Slot>> {
    spec.split(',').map(str::trim).filter(|part| !part.is_empty()).map(|part| slot(part, total)).collect()
}

fn slot(part: &str, total: usize) -> Result<Slot> {
    if part == "b" {
        return Ok(Slot::Blank);
    }
    let (page, turn) = part.split_once('r').unwrap_or((part, "0"));
    match (page.parse::<usize>(), turn.parse::<i64>()) {
        (Ok(number), Ok(turn)) if (1..=total).contains(&number) => Ok(Slot::Page { index: number - 1, turn }),
        (_, Err(_)) => Err(Error::invalid("The page order can't be read")),
        _ => Err(pages::out_of_range(page, total)),
    }
}

/// Turns the added pages and puts blank ones between them.
fn arrange(result: &mut Assembler, source: &Source, slots: &[Slot]) -> Result<()> {
    let mut added = std::mem::take(&mut result.pages).into_iter();
    for (at, slot) in slots.iter().enumerate() {
        let page = match slot {
            Slot::Page { turn, .. } => {
                let page = added.next().ok_or_else(Error::damaged)?;
                let rotate = Frame::of(&result.doc, page).rotate + turn;
                result.doc.get_dictionary_mut(page)?.set("Rotate", rotate % 360);
                page
            }
            Slot::Blank => {
                let (w, h) = neighbour_size(source, slots, at);
                let sides: Vec<Object> = [0.0, 0.0, w, h].map(Object::from).to_vec();
                let blank = dictionary! { "Type" => "Page", "MediaBox" => sides, "Resources" => Dictionary::new() };
                result.doc.try_add_object(blank)?
            }
        };
        result.pages.push(page);
    }
    Ok(())
}

/// The size, as seen, of the page before, or else the next one.
fn neighbour_size(source: &Source, slots: &[Slot], at: usize) -> (f64, f64) {
    let mut near = slots[..at].iter().rev().chain(&slots[at..]);
    let Some(Slot::Page { index, turn }) = near.find(|slot| slot.index().is_some()) else {
        return Frame::of(&source.pdf.doc, source.pdf.pages[0]).size();
    };
    let (w, h) = Frame::of(&source.pdf.doc, source.pdf.pages[*index]).size();
    if turn % 180 == 0 { (w, h) } else { (h, w) }
}
