//! Job folders and small PDFs for tests.

use std::path::PathBuf;
use std::sync::atomic::{AtomicU32, Ordering};

use lopdf::encryption::{EncryptionState, EncryptionVersion, Permissions};
use lopdf::{Dictionary, Document, Object, Stream, dictionary};
use serde_json::Value;

use crate::error::Result;
use crate::job::{Input, Job, Reply, Secrets};

/// A folder of its own, deleted at the end of the test.
pub struct Scratch {
    pub dir: PathBuf,
}

impl Scratch {
    pub fn new() -> Self {
        static NEXT: AtomicU32 = AtomicU32::new(0);
        let name = format!("tools-engine-{}-{}", std::process::id(), NEXT.fetch_add(1, Ordering::Relaxed));
        let dir = std::env::temp_dir().join(name);
        std::fs::create_dir_all(&dir).unwrap();
        Self { dir }
    }

    pub fn input(&self, name: &str, bytes: &[u8]) -> Input {
        let path = self.dir.join(format!("in-{name}"));
        std::fs::write(&path, bytes).unwrap();
        Input { path, name: name.into(), password: None }
    }

    pub fn run(&self, op: &str, inputs: Vec<Input>, options: Value) -> Result<Reply> {
        let out_dir = self.dir.clone();
        crate::ops::dispatch(&Job { op: op.into(), inputs, out_dir, options, secrets: Secrets::default() })
    }
}

impl Drop for Scratch {
    fn drop(&mut self) {
        let _ = std::fs::remove_dir_all(&self.dir);
    }
}

impl Reply {
    /// The bytes of the only file.
    pub fn bytes(&self) -> Vec<u8> {
        std::fs::read(&self.files[0].path).unwrap()
    }
}

/// One page per content stream, with Helvetica as `/F` and Helvetica-Bold as `/B`. `page` is merged into each page.
pub fn pdf(contents: &[&str], page: &Dictionary) -> Document {
    let mut document = Document::with_version("1.5");
    let parent = document.new_object_id();
    let font = |name: &str| dictionary! { "Type" => "Font", "Subtype" => "Type1", "BaseFont" => name, "Encoding" => "WinAnsiEncoding" };
    let resources = document.add_object(dictionary! {
        "Font" => dictionary! { "F" => font("Helvetica"), "B" => font("Helvetica-Bold") },
    });
    let kids: Vec<Object> = contents
        .iter()
        .map(|content| {
            let contents = document.add_object(Stream::new(dictionary! {}, content.as_bytes().to_vec()));
            let mut dict = dictionary! {
                "Type" => "Page",
                "Parent" => parent,
                "MediaBox" => vec![0.into(), 0.into(), 600.into(), 800.into()],
                "Resources" => resources,
                "Contents" => contents,
            };
            page.iter().for_each(|(key, value)| dict.set(key.clone(), value.clone()));
            document.add_object(dict).into()
        })
        .collect();
    let pages = dictionary! { "Type" => "Pages", "Count" => kids.len() as i64, "Kids" => kids };
    document.objects.insert(parent, pages.into());
    let root = document.add_object(dictionary! { "Type" => "Catalog", "Pages" => parent });
    document.trailer.set("Root", root);
    document
}

pub fn bytes(document: &mut Document) -> Vec<u8> {
    let mut bytes = vec![];
    document.save_to(&mut bytes).unwrap();
    bytes
}

pub fn locked(mut document: Document, password: &str) -> Vec<u8> {
    let id = Object::string_literal(vec![7; 16]);
    document.trailer.set("ID", vec![id.clone(), id]);
    let version = EncryptionVersion::V2 {
        document: &document,
        owner_password: "owner",
        user_password: password,
        key_length: 128,
        permissions: Permissions::all(),
    };
    let state = EncryptionState::try_from(version).unwrap();
    document.encrypt(&state).unwrap();
    bytes(&mut document)
}
