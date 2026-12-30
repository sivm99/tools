use lopdf::{Dictionary, Object, text_string};
use serde::Deserialize;
use serde_json::json;

use crate::error::Result;
use crate::job::{Input, Job, Reply};
use crate::pdf::assemble::{Assembler, Source};
use crate::pdf::outline::Item;
use crate::pdf::{self, save};

#[derive(Deserialize)]
struct Options {
    bookmarks: bool,
}

pub fn run(job: &Job) -> Result<Reply> {
    let options: Options = job.options()?;
    let mut result = Assembler::new();
    let mut was_locked = false;
    for input in &job.inputs {
        let source = Source::new(pdf::open(input)?)?;
        was_locked |= source.pdf.was_locked;
        let everything: Vec<usize> = (0..source.pdf.pages.len()).collect();
        let first = result.pages.len();
        let bookmarks = result.add(&source, &everything)?;
        if options.bookmarks {
            let page = result.pages.get(first).map(|&page| Object::Array(vec![page.into(), "Fit".into()]));
            result.outline.push(file_bookmark(input, page, bookmarks));
        }
    }
    let pages = result.pages.len();
    let bytes = save::to_bytes(&mut result.finish()?)?;
    let meta = json!({ "pages": pages, "files": job.inputs.len(), "wasLocked": was_locked });
    Reply::file(&job.out_dir, format!("{}-merged.pdf", job.input()?.stem()), &bytes, meta)
}

fn file_bookmark(input: &Input, dest: Option<Object>, children: Vec<Item>) -> Item {
    let mut dict = Dictionary::new();
    dict.set("Title", text_string(input.stem()));
    Item { dict, dest, is_open: false, children }
}
