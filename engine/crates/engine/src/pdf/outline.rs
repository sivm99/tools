use std::collections::HashSet;

use lopdf::{Dictionary, Document, Object, ObjectId};

use super::dests::{Dests, dict};
use crate::error::Result;

const MAX_DEPTH: usize = 24;
const MAX_ITEMS: usize = 20_000;

/// A bookmark and the ones beneath it.
#[derive(Default)]
pub struct Item {
    /// What stays as it is: title, colour, style, and an action that isn't a jump to a page.
    pub dict: Dictionary,
    /// `[page /Fit …]`
    pub dest: Option<Object>,
    pub is_open: bool,
    pub children: Vec<Item>,
}

pub fn read(doc: &Document, dests: &Dests) -> Vec<Item> {
    let Some(root) = doc.catalog().ok().and_then(|catalog| dict(doc, catalog, b"Outlines")) else {
        return vec![];
    };
    level(doc, dests, root, 0, &mut HashSet::new())
}

fn level(doc: &Document, dests: &Dests, parent: &Dictionary, depth: usize, seen: &mut HashSet<ObjectId>) -> Vec<Item> {
    let mut items = Vec::new();
    let mut next = parent.get(b"First").and_then(Object::as_reference);
    while let Ok(id) = next {
        let Ok(entry) = doc.get_dictionary(id) else { break };
        if depth >= MAX_DEPTH || seen.len() >= MAX_ITEMS || !seen.insert(id) {
            break;
        }
        items.push(item(doc, dests, entry, depth, seen));
        next = entry.get(b"Next").and_then(Object::as_reference);
    }
    items
}

fn item(doc: &Document, dests: &Dests, entry: &Dictionary, depth: usize, seen: &mut HashSet<ObjectId>) -> Item {
    let dest = dests.of(doc, entry);
    let mut kept = Dictionary::new();
    for key in [&b"Title"[..], b"C", b"F"].into_iter().chain(dest.is_none().then_some(&b"A"[..])) {
        if let Ok(value) = entry.get_deref(key, doc) {
            kept.set(key, value.clone());
        }
    }
    let is_open = entry.get_deref(b"Count", doc).and_then(Object::as_i64).is_ok_and(|count| count > 0);
    Item { dict: kept, dest, is_open, children: level(doc, dests, entry, depth + 1, seen) }
}

/// Writes the bookmarks and returns the object the catalog has to point at.
pub fn write(doc: &mut Document, items: Vec<Item>) -> Result<ObjectId> {
    let root = doc.try_new_object_id()?;
    let mut dict = Dictionary::new();
    dict.set("Type", "Outlines");
    let shown = write_level(doc, root, &mut dict, items)?;
    dict.set("Count", shown);
    doc.set_object(root, dict);
    Ok(root)
}

/// Returns how many bookmarks show when everything keeps its open or closed state.
fn write_level(doc: &mut Document, parent: ObjectId, holder: &mut Dictionary, items: Vec<Item>) -> Result<i64> {
    let ids = items.iter().map(|_| doc.try_new_object_id()).collect::<lopdf::Result<Vec<_>>>()?;
    let (Some(&first), Some(&last)) = (ids.first(), ids.last()) else { return Ok(0) };
    holder.set("First", first);
    holder.set("Last", last);
    let mut shown = 0;
    for (index, item) in items.into_iter().enumerate() {
        let mut dict = item.dict;
        dict.set("Parent", parent);
        if let Some(dest) = item.dest {
            dict.set("Dest", dest);
        }
        if index > 0 {
            dict.set("Prev", ids[index - 1]);
        }
        if let Some(&next) = ids.get(index + 1) {
            dict.set("Next", next);
        }
        let below = write_level(doc, ids[index], &mut dict, item.children)?;
        if below > 0 {
            dict.set("Count", if item.is_open { below } else { -below });
        }
        shown += 1 + if item.is_open { below } else { 0 };
        doc.set_object(ids[index], dict);
    }
    Ok(shown)
}
