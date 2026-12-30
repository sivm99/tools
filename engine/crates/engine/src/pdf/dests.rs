use std::collections::{HashMap, HashSet};

use lopdf::{Dictionary, Document, Object, ObjectId};

use crate::error::Result;

const MAX_NODES: usize = 50_000;

/// Finds the page a link or bookmark leads to, whichever way it is written.
pub struct Dests {
    names: HashMap<Vec<u8>, Object>,
    pages: Vec<ObjectId>,
}

impl Dests {
    pub fn collect(doc: &Document, pages: &[ObjectId]) -> Self {
        let mut names = HashMap::new();
        if let Ok(catalog) = doc.catalog() {
            if let Some(old_style) = dict(doc, catalog, b"Dests") {
                names.extend(old_style.iter().map(|(name, value)| (name.clone(), value.clone())));
            }
            if let Some(tree) = dict(doc, catalog, b"Names").and_then(|names| names.get(b"Dests").ok()) {
                read_tree(doc, tree, &mut names);
            }
        }
        Self { names, pages: pages.to_vec() }
    }

    /// `[page /Fit …]` with a reference to the page, or nothing when it leads nowhere.
    pub fn explicit(&self, doc: &Document, dest: &Object) -> Option<Object> {
        let (_, mut value) = doc.dereference(dest).ok()?;
        if let Object::Name(name) | Object::String(name, _) = value {
            value = doc.dereference(self.names.get(name)?).ok()?.1;
        }
        if let Object::Dictionary(holder) = value {
            value = holder.get_deref(b"D", doc).ok()?;
        }
        let mut list = value.as_array().ok()?.clone();
        let page = match list.first()? {
            Object::Reference(id) => *id,
            Object::Integer(index) => *self.pages.get(usize::try_from(*index).ok()?)?,
            _ => return None,
        };
        list[0] = page.into();
        Some(Object::Array(list))
    }

    /// The destination of anything with `/Dest` or a "go to" `/A`.
    pub fn of(&self, doc: &Document, owner: &Dictionary) -> Option<Object> {
        if let Ok(dest) = owner.get(b"Dest") {
            return self.explicit(doc, dest);
        }
        let action = dict(doc, owner, b"A")?;
        let is_jump = action.get(b"S").and_then(Object::as_name).is_ok_and(|kind| kind == b"GoTo");
        if is_jump { self.explicit(doc, action.get(b"D").ok()?) } else { None }
    }

    /// Rewrites the page's links so they no longer depend on names kept elsewhere in the file.
    pub fn settle_links(&self, doc: &mut Document, page: ObjectId) -> Result<()> {
        for mut link in annotations(doc, page) {
            let Some(id) = link.id else { continue };
            if link.is(b"Link")
                && let Some(dest) = self.of(doc, &link.dict)
            {
                link.dict.remove(b"A");
                link.dict.set("Dest", dest);
                doc.set_object(id, link.dict);
            }
        }
        Ok(())
    }
}

pub struct Annotation {
    pub id: Option<ObjectId>,
    pub dict: Dictionary,
}

impl Annotation {
    pub fn is(&self, subtype: &[u8]) -> bool {
        self.dict.get(b"Subtype").and_then(Object::as_name).is_ok_and(|name| name == subtype)
    }
}

pub fn annotations(doc: &Document, page: ObjectId) -> Vec<Annotation> {
    let list = doc.get_dictionary(page).and_then(|page| page.get_deref(b"Annots", doc)).and_then(Object::as_array);
    let read = |entry: &Object| {
        let (id, value) = doc.dereference(entry).ok()?;
        Some(Annotation { id, dict: value.as_dict().ok()?.clone() })
    };
    list.map(|list| list.iter().filter_map(read).collect()).unwrap_or_default()
}

pub fn dict<'a>(doc: &'a Document, owner: &'a Dictionary, key: &[u8]) -> Option<&'a Dictionary> {
    owner.get_deref(key, doc).and_then(Object::as_dict).ok()
}

fn read_tree(doc: &Document, root: &Object, names: &mut HashMap<Vec<u8>, Object>) {
    let mut seen = HashSet::new();
    let mut stack = vec![root];
    while let Some(node) = stack.pop() {
        let Ok((id, Object::Dictionary(node))) = doc.dereference(node) else { continue };
        if seen.len() > MAX_NODES || id.is_some_and(|id| !seen.insert(id)) {
            continue;
        }
        if let Ok(kids) = node.get_deref(b"Kids", doc).and_then(Object::as_array) {
            stack.extend(kids);
        }
        if let Ok(pairs) = node.get_deref(b"Names", doc).and_then(Object::as_array) {
            for [name, value] in pairs.as_chunks::<2>().0 {
                if let Ok(name) = doc.dereference(name).and_then(|(_, name)| name.as_str()) {
                    names.insert(name.to_vec(), value.clone());
                }
            }
        }
    }
}
