//! Small PDFs made in code, and a way to run a job on them.

use std::sync::atomic::{AtomicUsize, Ordering};

use lopdf::{Dictionary, Document, EncryptionState, EncryptionVersion, Object, ObjectId, Permissions, Stream, dictionary};
use serde_json::{Value, json};

use crate::error::Result;
use crate::job::{Input, Job, Secrets};
use crate::ops;

pub struct Done {
    pub bytes: Vec<u8>,
    pub name: String,
    pub meta: Value,
}

impl Done {
    /// Reopens the result the way a reader would.
    pub fn doc(&self) -> Document {
        Document::load_mem(&self.bytes).unwrap()
    }

    pub fn texts(&self) -> Vec<String> {
        texts(&self.doc())
    }
}

pub fn texts(doc: &Document) -> Vec<String> {
    doc.get_pages().keys().map(|&page| doc.extract_text(&[page]).unwrap().trim().to_owned()).collect()
}

pub fn run(op: &str, options: Value, files: &[Vec<u8>]) -> Result<Done> {
    let inputs: Vec<_> = files.iter().map(|bytes| (bytes.as_slice(), None)).collect();
    run_with(op, options, &inputs, Secrets::default())
}

pub fn run_with(op: &str, options: Value, files: &[(&[u8], Option<&str>)], secrets: Secrets) -> Result<Done> {
    static NEXT: AtomicUsize = AtomicUsize::new(0);
    let number = NEXT.fetch_add(1, Ordering::Relaxed);
    let out_dir = std::env::temp_dir().join(format!("engine-test-{}-{number}", std::process::id()));
    std::fs::create_dir_all(&out_dir).unwrap();
    let input = |(index, (bytes, password)): (usize, &(&[u8], Option<&str>))| {
        let path = out_dir.join(format!("in-{index}"));
        std::fs::write(&path, bytes).unwrap();
        Input { path, name: format!("file{index}.pdf"), password: password.map(str::to_owned) }
    };
    let inputs = files.iter().enumerate().map(input).collect();
    let reply = ops::dispatch(&Job { op: op.into(), inputs, out_dir: out_dir.clone(), options, secrets });
    let done = reply.map(|reply| Done {
        bytes: std::fs::read(&reply.files[0].path).unwrap(),
        name: reply.files[0].name.clone(),
        meta: reply.meta,
    });
    std::fs::remove_dir_all(out_dir).unwrap();
    done
}

pub fn bytes(mut doc: Document) -> Vec<u8> {
    let mut bytes = Vec::new();
    doc.save_to(&mut bytes).unwrap();
    bytes
}

/// One page per text, 300 by 500 points.
pub fn text_pages(texts: &[&str]) -> Document {
    let mut doc = Document::with_version("1.4");
    let root = doc.new_object_id();
    let pages: Vec<Object> = texts.iter().map(|text| page(&mut doc, root, text).into()).collect();
    let count = pages.len() as i64;
    let font = doc.add_object(super::text::font());
    let tree = dictionary! {
        "Type" => "Pages", "Kids" => pages, "Count" => count,
        "MediaBox" => vec![0.into(), 0.into(), 300.into(), 500.into()],
        "Resources" => dictionary! { "Font" => dictionary! { "F1" => font } },
    };
    doc.objects.insert(root, tree.into());
    let catalog = doc.add_object(dictionary! { "Type" => "Catalog", "Pages" => root });
    doc.trailer.set("Root", catalog);
    doc
}

fn page(doc: &mut Document, parent: ObjectId, text: &str) -> ObjectId {
    let content = format!("BT /F1 24 Tf 40 400 Td ({text}) Tj ET");
    let content = doc.add_object(Stream::new(Dictionary::new(), content.into_bytes()));
    doc.add_object(dictionary! { "Type" => "Page", "Parent" => parent, "Contents" => content })
}

/// Three pages, the last one inside a second node that turns it by 90°.
pub fn nested_tree() -> Document {
    let mut doc = text_pages(&["one", "two", "three"]);
    let root = doc.catalog().unwrap().get(b"Pages").unwrap().as_reference().unwrap();
    let node = doc.new_object_id();
    let kids = doc.get_dictionary_mut(root).unwrap().get_mut(b"Kids").unwrap().as_array_mut().unwrap();
    let last = kids.pop().unwrap();
    kids.push(node.into());
    doc.get_dictionary_mut(last.as_reference().unwrap()).unwrap().set("Parent", node);
    let inner = dictionary! { "Type" => "Pages", "Parent" => root, "Rotate" => 90, "Count" => 1, "Kids" => vec![last] };
    doc.objects.insert(node, inner.into());
    doc
}

/// A soft photo-like picture of `side` pixels, drawn 72 points wide on every page.
pub fn image_pages(pages: usize, side: usize, space: &str) -> Document {
    let mut doc = text_pages(&vec!["picture"; pages]);
    let channels = match space { "DeviceGray" => 1, "DeviceRGB" => 3, _ => 4 };
    let wave = |at: usize| ((at as f64 / 40.0).sin() * 90.0 + 128.0) as usize;
    let data = (0..side * side * channels).map(|at| {
        let (x, y) = (at / channels % side, at / channels / side);
        ((wave(x) + wave(y) * (at % channels + 1) + at * 7919 % 5) / 4) as u8
    });
    let info = dictionary! {
        "Type" => "XObject", "Subtype" => "Image", "Width" => side as i64, "Height" => side as i64,
        "BitsPerComponent" => 8, "ColorSpace" => space,
    };
    let mut image = Stream::new(info, data.collect());
    image.compress().unwrap();
    for page in doc.page_iter().collect::<Vec<_>>() {
        let image = doc.add_object(image.clone());
        doc.add_xobject(page, "Im1", image).unwrap();
        doc.add_page_contents(page, b"q 72 0 0 72 40 40 cm /Im1 Do Q".to_vec()).unwrap();
    }
    doc
}

/// Locked with the older RC4 method. An empty `user` password only restricts printing and so on.
pub fn lock_rc4(mut doc: Document, user: &str) -> Vec<u8> {
    let id = Object::string_literal("0123456789abcdef");
    doc.trailer.set("ID", vec![id.clone(), id]);
    let version = EncryptionVersion::V2 {
        document: &doc,
        owner_password: "owner",
        user_password: user,
        key_length: 128,
        permissions: Permissions::PRINTABLE,
    };
    let state = EncryptionState::try_from(version).unwrap();
    doc.encrypt(&state).unwrap();
    bytes(doc)
}

pub fn password(new: &str) -> Secrets {
    Secrets { new_password: new.into(), owner_password: String::new() }
}

/// The options of `protect` with everything allowed or nothing.
pub fn allow(everything: bool) -> Value {
    json!({ "print": everything, "copy": everything, "edit": everything })
}
