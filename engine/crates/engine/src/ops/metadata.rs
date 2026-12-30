use lopdf::{Dictionary, Document, Object, decode_text_string, text_string};
use serde::Deserialize;
use serde_json::{Value, json};

use crate::error::{Error, Result};
use crate::job::{Input, Job, Reply};
use crate::pdf::{self, Pdf, tree};

/// Fields left empty keep what the file has, unless `strip` clears everything first.
#[derive(Deserialize)]
struct Options {
    strip: bool,
    title: String,
    author: String,
    subject: String,
    keywords: String,
}

pub fn run(job: &Job) -> Result<Reply> {
    let options: Options = job.options()?;
    let mut pdf = pdf::open(job.input()?)?;
    let mut info = info(&pdf.doc);
    let before = describe(&info);
    if options.strip {
        info = Dictionary::new();
        pdf.drop_app_data();
        pdf.drop_metadata();
        pdf.doc.trailer.remove(b"ID");
    }
    let given = [
        ("Title", &options.title),
        ("Author", &options.author),
        ("Subject", &options.subject),
        ("Keywords", &options.keywords),
    ];
    for (key, value) in given.into_iter().filter(|(_, value)| !value.trim().is_empty()) {
        info.set(key, text_string(value.trim()));
    }
    // A second copy of the same facts, which would now contradict these.
    pdf.doc.catalog_mut()?.remove(b"Metadata");
    pdf.doc.trailer.remove(b"Info");
    if !info.is_empty() {
        let info = pdf.doc.try_add_object(info)?;
        pdf.doc.trailer.set("Info", info);
    }
    pdf.reply(job, if options.strip { "clean" } else { "details" }, before)
}

fn info(doc: &Document) -> Dictionary {
    doc.trailer.get_deref(b"Info", doc).and_then(Object::as_dict).cloned().unwrap_or_default()
}

fn describe(info: &Dictionary) -> Value {
    let read = |key: &[u8]| info.get(key).and_then(decode_text_string).unwrap_or_default();
    json!({
        "title": read(b"Title"), "author": read(b"Author"), "subject": read(b"Subject"),
        "keywords": read(b"Keywords"), "creator": read(b"Creator"), "producer": read(b"Producer"),
    })
}

/// Opens a file with its password (or repairs it) and writes it back clean and unlocked.
pub fn resave(job: &Job) -> Result<Reply> {
    let input = job.input()?;
    if job.op == "repair" {
        let (pdf, was_broken) = rescue(input)?;
        let lost = pdf.pages.len() - pdf.readable_pages();
        return pdf.reply(job, "repaired", json!({ "wasBroken": was_broken, "lost": lost }));
    }
    let pdf = pdf::open(input)?;
    if !pdf.was_locked {
        return Err(Error::new("not_locked", format!("{} isn't locked. You can use it as it is.", input.name)));
    }
    pdf.reply(job, "unlocked", json!({}))
}

/// Reads the file as it is and by searching it for pages, and keeps the attempt that finds more.
fn rescue(input: &Input) -> Result<(Pdf, bool)> {
    let mut bytes = std::fs::read(&input.path)?;
    let length = bytes.len();
    if !bytes.windows(5).any(|part| part == b"%PDF-") {
        bytes.splice(0..0, *b"%PDF-1.7\n");
    }
    let read = |rebuild| {
        let mut doc = pdf::load(&bytes, input, rebuild)?;
        tree::adopt_orphans(&mut doc)?;
        Pdf::new(doc, length)
    };
    let as_written = read(false);
    if let Err(error) = &as_written
        && error.code != "damaged"
    {
        return as_written.map(|pdf| (pdf, false));
    }
    let found = |pdf: &Result<Pdf>| pdf.as_ref().map_or(0, Pdf::readable_pages);
    let is_broken = as_written.as_ref().map_or(true, |pdf| {
        pdf.doc.xref_recovery.is_some() || pdf.readable_pages() < pdf.pages.len() || length != bytes.len()
    });
    if !is_broken {
        return as_written.map(|pdf| (pdf, false));
    }
    let searched = read(true);
    let best = if found(&searched) > found(&as_written) { searched } else { as_written };
    best.map(|pdf| (pdf, true)).map_err(|error| match error.code {
        "damaged" => Error::new("damaged", "This file is too damaged, we couldn't find any pages in it"),
        _ => error,
    })
}
