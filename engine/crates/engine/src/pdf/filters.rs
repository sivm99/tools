use lopdf::{Document, Object, ObjectId};

/// Writes each stream's unpacking settings into the stream itself. The library doesn't follow
/// references there, and data unpacked with the wrong settings looks fine but isn't.
pub fn inline(doc: &mut Document) {
    let mut found: Vec<(ObjectId, &'static str, Object)> = Vec::new();
    for (&id, object) in &doc.objects {
        let Object::Stream(stream) = object else { continue };
        for key in ["Filter", "DecodeParms"] {
            if let Ok(value) = stream.dict.get(key.as_bytes())
                && let Some(plain) = resolve(doc, value, 0)
            {
                found.push((id, key, plain));
            }
        }
    }
    for (id, key, value) in found {
        if let Ok(stream) = doc.get_object_mut(id).and_then(Object::as_stream_mut) {
            stream.dict.set(key, value);
        }
    }
}

/// The value without references, except to streams. `None` when it has none.
fn resolve(doc: &Document, value: &Object, depth: usize) -> Option<Object> {
    if depth > 3 {
        return None;
    }
    match value {
        Object::Reference(_) => {
            let target = doc.dereference(value).map_or(&Object::Null, |(_, target)| target);
            let is_stream = target.as_stream().is_ok();
            (!is_stream).then(|| resolve(doc, target, depth + 1).unwrap_or_else(|| target.clone()))
        }
        Object::Array(list) => {
            let mut list = list.clone();
            let mut changed = false;
            for item in &mut list {
                if let Some(plain) = resolve(doc, item, depth + 1) {
                    (*item, changed) = (plain, true);
                }
            }
            changed.then_some(Object::Array(list))
        }
        Object::Dictionary(dict) => {
            let mut dict = dict.clone();
            let mut changed = false;
            for (_, item) in &mut dict {
                if let Some(plain) = resolve(doc, item, depth + 1) {
                    (*item, changed) = (plain, true);
                }
            }
            changed.then_some(Object::Dictionary(dict))
        }
        _ => None,
    }
}

#[cfg(test)]
mod tests {
    use lopdf::{Dictionary, Stream, dictionary};

    use super::*;

    #[test]
    fn follows_references_to_settings() {
        let mut doc = Document::new();
        let columns = doc.add_object(3);
        let settings = doc.add_object(dictionary! { "Predictor" => 15, "Colors" => 1, "Columns" => columns });
        // Two rows, the second one stored as the difference to the first.
        let mut stream = Stream::new(Dictionary::new(), vec![0, 1, 2, 3, 2, 1, 1, 1]);
        stream.content = {
            let mut encoder = flate2::write::ZlibEncoder::new(Vec::new(), flate2::Compression::default());
            std::io::Write::write_all(&mut encoder, &stream.content).unwrap();
            encoder.finish().unwrap()
        };
        stream.dict.set("Filter", "FlateDecode");
        stream.dict.set("DecodeParms", settings);
        let id = doc.add_object(stream);
        inline(&mut doc);
        let plain = doc.get_object(id).unwrap().as_stream().unwrap().get_plain_content().unwrap();
        assert_eq!(plain, [1, 2, 3, 2, 3, 4]);
    }
}
