use std::collections::HashMap;

use lopdf::{Document, Object, ObjectId, SaveOptions};

use crate::error::Result;

/// Writes the document without anything it doesn't use, packed as tightly as the format allows.
pub fn to_bytes(doc: &mut Document) -> Result<Vec<u8>> {
    tidy(doc);
    write(doc)
}

/// Drops leftovers of earlier versions of the file and unused objects, and numbers the rest from 1.
pub fn tidy(doc: &mut Document) {
    let trailer = std::mem::take(&mut doc.trailer);
    for key in [&b"Root"[..], b"Info", b"ID"] {
        if let Ok(value) = trailer.get(key) {
            doc.trailer.set(key, value.clone());
        }
    }
    for object in doc.objects.values_mut() {
        if let Object::Stream(stream) = object {
            stream.dict.set("Length", stream.content.len() as i64);
        }
    }
    doc.prune_objects();
    renumber(doc);
}

pub fn write(doc: &mut Document) -> Result<Vec<u8>> {
    let options = SaveOptions::builder()
        .use_object_streams(true)
        .use_xref_streams(true)
        .max_objects_per_stream(200)
        .compression_level(9)
        .build();
    let mut bytes = Vec::new();
    doc.save_with_options(&mut bytes, options)?;
    Ok(bytes)
}

fn renumber(doc: &mut Document) {
    let old = std::mem::take(&mut doc.objects);
    let ids: HashMap<ObjectId, ObjectId> = old.keys().zip(1..).map(|(&id, number)| (id, (number, 0))).collect();
    doc.max_id = ids.len() as u32;
    doc.objects = old.into_iter().map(|(id, object)| (ids[&id], object)).collect();
    doc.traverse_objects(|object| {
        if let Object::Reference(id) = object {
            // A reference to nothing would otherwise land on whatever takes that number now.
            *object = ids.get(id).map_or(Object::Null, |&id| id.into());
        }
    });
}
