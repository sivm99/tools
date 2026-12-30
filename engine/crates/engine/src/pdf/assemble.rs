use std::collections::HashSet;

use lopdf::{Dictionary, Document, Object, ObjectId, dictionary};

use super::copy::Copier;
use super::dests::{Annotation, Dests, annotations};
use super::forms::{Arrivals, Extras};
use super::outline::{self, Item};
use super::{Pdf, tree};
use crate::error::Result;

/// Builds a new document out of pages of others. Only what those pages use comes along.
pub struct Assembler {
    pub doc: Document,
    pub pages: Vec<ObjectId>,
    pub outline: Vec<Item>,
    extras: Extras,
    language: Option<Object>,
}

/// Reads a file once, so that pages can be taken from it many times.
pub struct Source {
    pub pdf: Pdf,
    dests: Dests,
}

impl Source {
    pub fn new(mut pdf: Pdf) -> Result<Self> {
        let dests = Dests::collect(&pdf.doc, &pdf.pages);
        for &page in &pdf.pages {
            dests.settle_links(&mut pdf.doc, page)?;
        }
        Ok(Self { pdf, dests })
    }
}

impl Assembler {
    pub fn new() -> Self {
        Self {
            doc: Document::with_version("1.7"),
            pages: vec![],
            outline: vec![],
            extras: Extras::default(),
            language: None,
        }
    }

    /// Adds pages (0-based, repeats allowed) and returns the file's bookmarks that still lead somewhere.
    pub fn add(&mut self, source: &Source, order: &[usize]) -> Result<Vec<Item>> {
        let Source { pdf, dests } = source;
        let chosen: Vec<ObjectId> = order.iter().filter_map(|&index| pdf.pages.get(index).copied()).collect();
        let kept: HashSet<ObjectId> = chosen.iter().copied().collect();
        let mut copier = Copier::new(&pdf.doc, &mut self.doc, left_out(pdf, &kept));
        let mut first = HashSet::new();
        for &page in &chosen {
            if first.insert(page) {
                copier.place(page)?;
            }
        }
        let mut widgets = Vec::new();
        for page in chosen {
            let mut notes = annotations(&pdf.doc, page);
            notes.retain(|note| !note.is(b"Link") || leads_somewhere(note, &kept));
            let is_first = first.remove(&page);
            let new = copy_page(&mut copier, pdf, page, &notes, is_first)?;
            self.pages.push(new);
            widgets.extend(notes.into_iter().filter(|note| is_first && note.is(b"Widget")));
        }
        let arrivals = Arrivals::copy(&pdf.doc, &mut copier, &widgets)?;
        let bookmarks = keep_alive(&mut copier, outline::read(&pdf.doc, dests))?;
        copier.finish()?;
        self.extras.merge(&mut self.doc, arrivals);
        let language = pdf.doc.catalog().and_then(|catalog| catalog.get_deref(b"Lang", &pdf.doc)).ok();
        self.language = self.language.take().or(language.filter(|value| value.as_str().is_ok()).cloned());
        Ok(bookmarks)
    }

    /// Carries title, author and so on over.
    pub fn keep_info(&mut self, source: &Source) -> Result<()> {
        let doc = &source.pdf.doc;
        if let Ok(info) = doc.trailer.get_deref(b"Info", doc).and_then(Object::as_dict) {
            let mut copier = Copier::new(doc, &mut self.doc, HashSet::new());
            let info = copier.dict(info)?;
            let id = copier.add(info)?;
            copier.finish()?;
            self.doc.trailer.set("Info", id);
        }
        Ok(())
    }

    pub fn finish(mut self) -> Result<Document> {
        let root = self.doc.try_new_object_id()?;
        for &page in &self.pages {
            self.doc.get_dictionary_mut(page)?.set("Parent", root);
        }
        tree::set_kids(&mut self.doc, root, &self.pages);
        let mut catalog = dictionary! { "Type" => "Catalog", "Pages" => root };
        if let Some(language) = self.language {
            catalog.set("Lang", language);
        }
        if !self.outline.is_empty() {
            catalog.set("Outlines", outline::write(&mut self.doc, self.outline)?);
            catalog.set("PageMode", "UseOutlines");
        }
        self.extras.write(&mut self.doc, &mut catalog)?;
        let catalog = self.doc.try_add_object(catalog)?;
        self.doc.trailer.set("Root", catalog);
        Ok(self.doc)
    }
}

fn left_out(pdf: &Pdf, kept: &HashSet<ObjectId>) -> HashSet<ObjectId> {
    let widgets = |page| annotations(&pdf.doc, page).into_iter().filter(|note| note.is(b"Widget"));
    let gone = pdf.pages.iter().copied().filter(|page| !kept.contains(page));
    let mut skip: HashSet<ObjectId> = gone.flat_map(|page| widgets(page).filter_map(|note| note.id)).collect();
    for id in kept.iter().flat_map(|&page| widgets(page)).filter_map(|note| note.id) {
        skip.remove(&id);
    }
    skip
}

fn leads_somewhere(link: &Annotation, kept: &HashSet<ObjectId>) -> bool {
    let target = link.dict.get(b"Dest").and_then(Object::as_array).ok().and_then(|dest| dest.first());
    target.and_then(|page| page.as_reference().ok()).is_none_or(|page| kept.contains(&page))
}

/// The first copy of a page keeps its annotations' identity, which form fields rely on.
fn copy_page(
    copier: &mut Copier, pdf: &Pdf, page: ObjectId, notes: &[Annotation], is_first: bool,
) -> Result<ObjectId> {
    let mut dict = pdf.doc.get_dictionary(page)?.clone();
    for key in [&b"Parent"[..], b"B", b"StructParents", b"Annots"] {
        dict.remove(key);
    }
    let mut dict = copier.dict(&dict)?;
    let new = match copier.reference(page)? {
        Object::Reference(id) if is_first => id,
        _ => copier.add(Object::Null)?,
    };
    if !notes.is_empty() {
        let copy = |note: &Annotation| copy_note(copier, note, new, is_first);
        dict.set("Annots", notes.iter().map(copy).collect::<Result<Vec<_>>>()?);
    }
    copier.set(new, dict);
    Ok(new)
}

fn copy_note(copier: &mut Copier, note: &Annotation, page: ObjectId, is_first: bool) -> Result<Object> {
    if let (Some(id), true) = (note.id, is_first) {
        return copier.reference(id);
    }
    let mut dict: Dictionary = copier.dict(&note.dict)?;
    if dict.has(b"P") {
        dict.set("P", page);
    }
    Ok(copier.add(dict)?.into())
}

fn keep_alive(copier: &mut Copier, items: Vec<Item>) -> Result<Vec<Item>> {
    let mut alive = Vec::new();
    for mut item in items {
        item.children = keep_alive(copier, item.children)?;
        item.dict = copier.dict(&item.dict)?;
        item.dest = item.dest.map(|dest| copier.object(&dest)).transpose()?.filter(has_page);
        if item.dest.is_some() || !item.children.is_empty() || item.dict.has(b"A") {
            alive.push(item);
        }
    }
    Ok(alive)
}

fn has_page(dest: &Object) -> bool {
    dest.as_array().is_ok_and(|dest| dest.first().is_some_and(|page| page.as_reference().is_ok()))
}
