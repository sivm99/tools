use std::collections::HashSet;

use lopdf::{Dictionary, Document, Object, ObjectId, dictionary};

use crate::error::{Error, Result};

const INHERITED: [&[u8]; 4] = [b"Resources", b"MediaBox", b"CropBox", b"Rotate"];
const MAX_PAGES: usize = 20_000;

/// Rebuilds the page tree as one flat list and gives every page the attributes it inherited.
pub fn flatten(doc: &mut Document) -> Result<Vec<ObjectId>> {
    let old_root = doc.catalog()?.get(b"Pages")?.as_reference()?;
    let leaves = leaves(doc, old_root)?;
    let root = doc.try_new_object_id()?;
    let mut seen = HashSet::new();
    let mut pages = Vec::with_capacity(leaves.len());
    for (id, inherited) in leaves {
        let mut page = doc.get_dictionary(id).cloned().unwrap_or_default();
        for (key, value) in inherited {
            if !page.has(&key) {
                page.set(key, value);
            }
        }
        page.set("Type", "Page");
        page.set("Parent", root);
        if seen.insert(id) {
            doc.set_object(id, page);
            pages.push(id);
        } else {
            pages.push(doc.try_add_object(page)?);
        }
    }
    if pages.is_empty() {
        return Err(Error::damaged());
    }
    set_kids(doc, root, &pages);
    doc.catalog_mut()?.set("Pages", root);
    Ok(pages)
}

/// Writes the page list node and points each page at it.
pub fn set_kids(doc: &mut Document, root: ObjectId, pages: &[ObjectId]) {
    let kids: Vec<Object> = pages.iter().map(|&id| id.into()).collect();
    doc.set_object(root, dictionary! { "Type" => "Pages", "Count" => pages.len() as i64, "Kids" => kids });
}

/// When the page list itself is lost, takes every page there is.
pub fn adopt_orphans(doc: &mut Document) -> Result<()> {
    let root = doc.catalog()?.get(b"Pages").and_then(Object::as_reference);
    if root.is_ok_and(|root| is_node(doc, root)) {
        return Ok(());
    }
    let is_page = |object: &Object| object.as_dict().is_ok_and(|dict| dict.has_type(b"Page"));
    let pages: Vec<_> = doc.objects.iter().filter(|(_, object)| is_page(object)).map(|(&id, _)| id).collect();
    let root = doc.try_new_object_id()?;
    set_kids(doc, root, &pages);
    doc.catalog_mut()?.set("Pages", root);
    Ok(())
}

fn leaves(doc: &mut Document, root: ObjectId) -> Result<Vec<(ObjectId, Dictionary)>> {
    let mut found = Vec::new();
    let mut nodes = HashSet::new();
    let mut stack = vec![(root, Dictionary::new())];
    while let Some((id, inherited)) = stack.pop() {
        if !is_node(doc, id) {
            found.push((id, inherited));
        } else if nodes.insert(id) {
            let inherited = passed_on(doc, id, inherited)?;
            let kids = kids(doc, id)?;
            stack.extend(kids.into_iter().rev().map(|kid| (kid, inherited.clone())));
        }
        if found.len() + stack.len() > MAX_PAGES + nodes.len() {
            return Err(Error::invalid(format!("This PDF has more than {MAX_PAGES} pages, that's too many")));
        }
    }
    Ok(found)
}

fn is_node(doc: &Document, id: ObjectId) -> bool {
    doc.get_dictionary(id).is_ok_and(|node| node.has(b"Kids") && !node.has_type(b"Page"))
}

fn passed_on(doc: &mut Document, id: ObjectId, mut inherited: Dictionary) -> Result<Dictionary> {
    let node = doc.get_dictionary(id)?.clone();
    for key in INHERITED {
        match node.get(key) {
            // One shared copy, however many pages use it.
            Ok(Object::Dictionary(inline)) => inherited.set(key, doc.try_add_object(inline.clone())?),
            Ok(value) => inherited.set(key, value.clone()),
            Err(_) => {}
        }
    }
    Ok(inherited)
}

fn kids(doc: &mut Document, id: ObjectId) -> Result<Vec<ObjectId>> {
    let node = doc.get_dictionary(id)?;
    let list = node.get_deref(b"Kids", doc).and_then(Object::as_array).cloned().unwrap_or_default();
    let mut kids = Vec::with_capacity(list.len());
    for kid in list {
        match kid {
            Object::Reference(kid) => kids.push(kid),
            Object::Dictionary(inline) => kids.push(doc.try_add_object(inline)?),
            _ => {}
        }
    }
    Ok(kids)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::pdf::testkit;

    #[test]
    fn pushes_inherited_attributes_down() {
        let mut doc = testkit::nested_tree();
        let pages = flatten(&mut doc).unwrap();
        assert_eq!(pages.len(), 3);
        for &id in &pages {
            let page = doc.get_dictionary(id).unwrap();
            assert!(page.has(b"MediaBox") && page.has(b"Resources"));
        }
        assert_eq!(doc.get_dictionary(pages[2]).unwrap().get(b"Rotate").unwrap().as_i64().unwrap(), 90);
        assert_eq!(doc.get_pages().len(), 3);
    }

    #[test]
    fn survives_a_tree_that_contains_itself() {
        let mut doc = testkit::nested_tree();
        let root = doc.catalog().unwrap().get(b"Pages").unwrap().as_reference().unwrap();
        doc.get_dictionary_mut(root).unwrap().get_mut(b"Kids").unwrap().as_array_mut().unwrap().push(root.into());
        assert_eq!(flatten(&mut doc).unwrap().len(), 3);
    }
}
