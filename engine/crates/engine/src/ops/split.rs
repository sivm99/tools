use std::io::{Cursor, Write};

use serde::Deserialize;
use serde_json::json;
use zip::write::SimpleFileOptions;
use zip::{CompressionMethod, ZipWriter};

use crate::error::{Error, Result};
use crate::job::{Job, Reply};
use crate::pdf::assemble::{Assembler, Source};
use crate::pdf::{self, pages, save};

#[derive(Deserialize)]
struct Options {
    mode: Mode,
    ranges: String,
    every: usize,
}

#[derive(Deserialize, Clone, Copy)]
#[serde(rename_all = "lowercase")]
enum Mode {
    Ranges,
    Every,
    Single,
}

pub fn run(job: &Job) -> Result<Reply> {
    let options: Options = job.options()?;
    let input = job.input()?;
    let source = Source::new(pdf::open(input)?)?;
    let parts = parts(&options, source.pdf.pages.len())?;
    let pages: usize = parts.iter().map(Vec::len).sum();
    let meta = json!({ "pages": pages, "files": parts.len(), "wasLocked": source.pdf.was_locked });
    if let [only] = parts.as_slice() {
        return Reply::file(&job.out_dir, format!("{}-split.pdf", input.stem()), &extract(&source, only)?, meta);
    }
    let mut zip = ZipWriter::new(Cursor::new(Vec::new()));
    let plain = SimpleFileOptions::default().compression_method(CompressionMethod::Stored);
    for (index, part) in parts.iter().enumerate() {
        zip.start_file(entry_name(input.stem(), index, parts.len(), part), plain).map_err(broken_zip)?;
        zip.write_all(&extract(&source, part)?)?;
    }
    let bytes = zip.finish().map_err(broken_zip)?.into_inner();
    Reply::file(&job.out_dir, format!("{}-split.zip", input.stem()), &bytes, meta)
}

fn parts(options: &Options, total: usize) -> Result<Vec<Vec<usize>>> {
    let every = match options.mode {
        Mode::Ranges => {
            let parts = pages::parts(&options.ranges, total)?;
            return if parts.is_empty() {
                Err(Error::invalid("Say which pages go into each file, like 1-3, 4-6"))
            } else {
                Ok(parts)
            };
        }
        Mode::Every => options.every.max(1),
        Mode::Single => 1,
    };
    Ok((0..total).collect::<Vec<_>>().chunks(every).map(<[usize]>::to_vec).collect())
}

fn extract(source: &Source, pages: &[usize]) -> Result<Vec<u8>> {
    let mut part = Assembler::new();
    part.outline = part.add(source, pages)?;
    part.keep_info(source)?;
    save::to_bytes(&mut part.finish()?)
}

/// Numbered, so that the files sort in order and never share a name.
fn entry_name(stem: &str, index: usize, count: usize, part: &[usize]) -> String {
    let stem: String = stem.chars().map(|c| if c.is_control() || "/\\:".contains(c) { '_' } else { c }).collect();
    let digits = count.to_string().len();
    let (first, last) = (part.first().map_or(0, |page| page + 1), part.last().map_or(0, |page| page + 1));
    let pages = if first == last { format!("page-{first}") } else { format!("pages-{first}-{last}") };
    format!("{:0digits$}-{}-{pages}.pdf", index + 1, stem.trim_start_matches('.'))
}

fn broken_zip(error: zip::result::ZipError) -> Error {
    Error::new("internal", error.to_string())
}
