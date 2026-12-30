//! Shared PDF helpers: opening, saving, page selections.

pub mod annots;
pub mod assemble;
pub mod content;
mod copy;
pub mod dedupe;
pub mod dests;
mod filters;
mod forms;
pub mod frame;
pub mod images;
pub mod outline;
pub mod pages;
pub mod save;
mod streams;
#[cfg(test)]
pub mod testkit;
pub mod text;
pub mod tree;

use lopdf::encryption::DecryptionError;
use lopdf::{Document, LoadOptions, Object, ObjectId};
use serde_json::{Value, json};

use crate::error::{Error, Result};
use crate::job::{Input, Job, Reply};

/// The most one stream may unpack to.
pub const MAX_STREAM: usize = 128 * 1024 * 1024;

pub struct Pdf {
    pub doc: Document,
    /// Every page has its own size, rotation and resources, nothing is inherited.
    pub pages: Vec<ObjectId>,
    pub was_locked: bool,
    pub bytes_in: usize,
}

/// Opens the file, with its password when it has one.
pub fn open(input: &Input) -> Result<Pdf> {
    let bytes = std::fs::read(&input.path)?;
    let doc = load(&bytes, input, false)?;
    let was_rebuilt = doc.xref_recovery.is_some();
    let pdf = Pdf::new(doc, bytes.len())?;
    if was_rebuilt && pdf.readable_pages() < pdf.pages.len() {
        return Err(Error::new("damaged", format!("Some pages of {} are missing. Try Repair PDF first", input.name)));
    }
    Ok(pdf)
}

impl Pdf {
    pub fn new(mut doc: Document, bytes_in: usize) -> Result<Self> {
        let was_locked = doc.was_encrypted();
        filters::inline(&mut doc);
        let pages = tree::flatten(&mut doc)?;
        Ok(Self { doc, pages, was_locked, bytes_in })
    }

    pub fn meta(&self) -> Value {
        json!({ "pages": self.pages.len(), "wasLocked": self.was_locked })
    }

    /// Pages that still have their content, or never had any.
    pub fn readable_pages(&self) -> usize {
        self.pages.iter().filter(|&&page| self.has_contents(page)).count()
    }

    /// lopdf's own list of a page's contents leaves out the ones that are missing.
    fn has_contents(&self, page: ObjectId) -> bool {
        let Ok(dict) = self.doc.get_dictionary(page) else { return false };
        let Ok(contents) = dict.get(b"Contents") else { return true };
        match self.doc.dereference(contents) {
            Ok((_, Object::Array(parts))) => parts.iter().all(|part| self.doc.dereference(part).is_ok()),
            Ok((_, Object::Stream(_) | Object::Null)) => true,
            _ => false,
        }
    }

    pub fn set_pages(&mut self, root: ObjectId, pages: &[ObjectId]) -> Result<()> {
        for &page in pages {
            self.doc.get_dictionary_mut(page)?.set("Parent", root);
        }
        tree::set_kids(&mut self.doc, root, pages);
        self.pages = pages.to_vec();
        Ok(())
    }

    /// Removes page previews and what editing programs store for themselves.
    pub fn drop_app_data(&mut self) {
        self.drop_keys(&[b"PieceInfo", b"Thumb"]);
    }

    /// Removes descriptions attached to the file or to anything inside it.
    pub fn drop_metadata(&mut self) {
        self.drop_keys(&[b"Metadata", b"LastModified"]);
    }

    fn drop_keys(&mut self, keys: &[&[u8]]) {
        for object in self.doc.objects.values_mut() {
            let dict = match object {
                Object::Dictionary(dict) => dict,
                Object::Stream(stream) => &mut stream.dict,
                _ => continue,
            };
            for key in keys {
                dict.remove(key);
            }
        }
    }

    /// Saves as `<stem>-<suffix>.pdf`. `extra` is added to the usual meta.
    pub fn reply(mut self, job: &Job, suffix: &str, extra: Value) -> Result<Reply> {
        let meta = with(self.meta(), extra);
        let name = format!("{}-{suffix}.pdf", job.input()?.stem());
        Reply::file(&job.out_dir, name, &save::to_bytes(&mut self.doc)?, meta)
    }
}

/// Adds the fields of `extra` to `meta`.
pub fn with(mut meta: Value, extra: Value) -> Value {
    if let (Some(meta), Value::Object(extra)) = (meta.as_object_mut(), extra) {
        meta.extend(extra);
    }
    meta
}

/// `rebuild` ignores the file's own index and looks for its objects instead.
pub fn load(bytes: &[u8], input: &Input, rebuild: bool) -> Result<Document> {
    let password = input.password.clone().filter(|password| !password.is_empty());
    let given = password.is_some();
    let options = LoadOptions {
        password,
        max_decompressed_size: Some(MAX_STREAM),
        force_reconstruct: rebuild,
        ..LoadOptions::default()
    };
    let mut doc = Document::load_mem_with_options(bytes, options).map_err(|error| explain(error, &input.name))?;
    if doc.trailer.has(b"Encrypt") {
        return Err(if given { Error::wrong_password(&input.name) } else { Error::password_needed(&input.name) });
    }
    if !streams::recover(&mut doc, bytes) {
        return Err(Error::damaged());
    }
    Ok(doc)
}

fn explain(error: lopdf::Error, name: &str) -> Error {
    match error {
        lopdf::Error::InvalidPassword | lopdf::Error::Decryption(DecryptionError::IncorrectPassword) => {
            Error::wrong_password(name)
        }
        lopdf::Error::Decryption(_) | lopdf::Error::UnsupportedSecurityHandler(_) => {
            Error::new("unsupported", format!("{name} is locked in a way we can't open"))
        }
        _ => Error::damaged(),
    }
}
