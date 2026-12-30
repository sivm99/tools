use crate::error::{Error, Result};
use crate::job::{Job, Reply};

mod compress;
mod crop;
mod extract_text;
mod images_to_pdf;
mod merge;
mod metadata;
mod n_up;
mod organize;
mod page_numbers;
#[cfg(test)]
mod pdf_tests;
mod pdf_to_images;
mod protect;
mod qr_read;
mod rotate;
mod split;
mod trace;
mod watermark;

pub fn dispatch(job: &Job) -> Result<Reply> {
    match job.op.as_str() {
        "merge" => merge::run(job),
        "split" => split::run(job),
        "organize" => organize::run(job),
        "rotate" => rotate::run(job),
        "crop" => crop::run(job),
        "compress" => compress::run(job),
        "protect" => protect::run(job),
        "watermark" => watermark::run(job),
        "page-numbers" => page_numbers::run(job),
        "n-up" => n_up::run(job),
        "metadata" => metadata::run(job),
        "images-to-pdf" => images_to_pdf::run(job),
        "pdf-to-images" => pdf_to_images::run(job),
        "extract-text" => extract_text::run(job),
        "trace" => trace::run(job),
        "qr-read" => qr_read::run(job),
        "unlock" | "repair" => metadata::resave(job),
        other => Err(Error::invalid(format!("Unknown tool {other}"))),
    }
}
