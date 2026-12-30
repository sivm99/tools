use std::collections::HashMap;
use std::hash::{DefaultHasher, Hash, Hasher};

use flate2::Compression;
use flate2::write::ZlibEncoder;
use lopdf::{Document, Object, ObjectId, Stream};
use rayon::prelude::*;

const MAX_UNPACKED: usize = 48 * 1024 * 1024;

/// Keeps one copy of streams that are exactly the same, such as a logo stored once per page.
pub fn merge_equal_streams(doc: &mut Document) {
    // Pictures become equal only once their masks are.
    for _ in 0..3 {
        let copies = copies(doc);
        if copies.is_empty() {
            return;
        }
        doc.objects.retain(|id, _| !copies.contains_key(id));
        doc.traverse_objects(|object| {
            if let Object::Reference(id) = object
                && let Some(&kept) = copies.get(id)
            {
                *id = kept;
            }
        });
    }
}

fn copies(doc: &Document) -> HashMap<ObjectId, ObjectId> {
    let mut kept: HashMap<(usize, u64), Vec<ObjectId>> = HashMap::new();
    let mut copies = HashMap::new();
    for (&id, object) in &doc.objects {
        let Object::Stream(stream) = object else { continue };
        let mut hasher = DefaultHasher::new();
        stream.content.hash(&mut hasher);
        let same = kept.entry((stream.content.len(), hasher.finish())).or_default();
        let is_equal = |other: &&ObjectId| {
            doc.objects.get(other).and_then(|other| other.as_stream().ok()).is_some_and(|other| {
                other.dict == stream.dict && other.content == stream.content
            })
        };
        match same.iter().find(is_equal) {
            Some(&first) => {
                copies.insert(id, first);
            }
            None => same.push(id),
        }
    }
    copies
}

/// Packs every stream again as tightly as possible.
pub fn repack(doc: &mut Document) {
    let mut streams: Vec<&mut Stream> = doc.objects.values_mut().filter_map(|object| object.as_stream_mut().ok()).collect();
    streams.par_iter_mut().for_each(|stream| {
        if let Some(packed) = packed(stream) {
            stream.set_plain_content(packed);
            stream.dict.set("Filter", "FlateDecode");
        }
    });
}

fn packed(stream: &Stream) -> Option<Vec<u8>> {
    const TEXTUAL: [&[u8]; 4] = [b"FlateDecode", b"LZWDecode", b"ASCII85Decode", b"ASCIIHexDecode"];
    let filters = stream.filters().unwrap_or_default();
    if stream.dict.has(b"F") || !filters.iter().all(|filter| TEXTUAL.contains(filter)) {
        return None;
    }
    let plain = stream.get_plain_content_with_limit(MAX_UNPACKED).ok()?;
    // Damaged data unpacks to nothing. Better to keep what is there.
    if plain.is_empty() {
        return None;
    }
    let mut encoder = ZlibEncoder::new(Vec::new(), Compression::best());
    std::io::Write::write_all(&mut encoder, &plain).ok()?;
    encoder.finish().ok().filter(|packed| packed.len() + 20 < stream.content.len())
}
