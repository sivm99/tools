use std::collections::HashSet;

use lopdf::{Dictionary, Document, Object, ObjectId, dictionary};

use super::copy::Copier;
use super::dests::{Annotation, dict};
use crate::error::Result;

/// Form fields and layers gathered from the files that go into one.
#[derive(Default)]
pub struct Extras {
    fields: Vec<ObjectId>,
    names: HashSet<Vec<u8>>,
    form: Dictionary,
    layers: Vec<Dictionary>,
}

/// Copied values of one file, to be merged once their objects have arrived.
pub struct Arrivals {
    fields: Vec<Object>,
    form: Dictionary,
    layers: Option<Dictionary>,
}

impl Arrivals {
    /// Takes the fields shown by `widgets`, and all layers.
    pub fn copy(source: &Document, copier: &mut Copier, widgets: &[Annotation]) -> Result<Self> {
        let nothing = Dictionary::new();
        let catalog = source.catalog().unwrap_or(&nothing);
        let form = dict(source, catalog, b"AcroForm").unwrap_or(&nothing);
        let shown: HashSet<ObjectId> = widgets.iter().filter_map(|widget| top_field(source, widget)).collect();
        let all = form.get_deref(b"Fields", source).and_then(Object::as_array).cloned().unwrap_or_default();
        let fields = all.iter().filter_map(|field| field.as_reference().ok()).filter(|id| shown.contains(id));
        let fields = fields.map(|id| copier.reference(id)).collect::<Result<_>>()?;
        let mut kept = Dictionary::new();
        for key in [&b"DR"[..], b"DA", b"NeedAppearances"] {
            if let Ok(value) = form.get_deref(key, source) {
                kept.set(key, value.clone());
            }
        }
        let layers = dict(source, catalog, b"OCProperties").map(|layers| copier.dict(layers)).transpose()?;
        Ok(Self { fields, form: copier.dict(&kept)?, layers })
    }
}

fn top_field(source: &Document, widget: &Annotation) -> Option<ObjectId> {
    let mut id = widget.id?;
    for _ in 0..64 {
        match source.get_dictionary(id).ok()?.get(b"Parent").and_then(Object::as_reference) {
            Ok(parent) => id = parent,
            Err(_) => return Some(id),
        }
    }
    None
}

impl Extras {
    pub fn merge(&mut self, doc: &mut Document, arrivals: Arrivals) {
        let mut names = Vec::new();
        for id in arrivals.fields.iter().filter_map(|field| field.as_reference().ok()) {
            self.fields.push(id);
            names.extend(self.settle_name(doc, id));
        }
        self.names.extend(names);
        self.layers.extend(arrivals.layers);
        if self.form.is_empty() {
            self.form = arrivals.form;
        } else {
            merge_resources(doc, &mut self.form, &arrivals.form);
        }
    }

    /// Two files may both have a field "name". Sharing it would tie their values together.
    fn settle_name(&self, doc: &mut Document, field: ObjectId) -> Option<Vec<u8>> {
        let title = doc.get_dictionary_mut(field).ok()?.get_mut(b"T").ok()?.as_str_mut().ok()?;
        if self.names.contains(title) {
            let is_wide = title.starts_with(b"\xFE\xFF");
            let original = title.clone();
            for number in 2.. {
                *title = original.clone();
                let suffix = format!("_{number}");
                title.extend(suffix.bytes().flat_map(|byte| if is_wide { vec![0, byte] } else { vec![byte] }));
                if !self.names.contains(title) {
                    break;
                }
            }
        }
        Some(title.clone())
    }

    pub fn write(mut self, doc: &mut Document, catalog: &mut Dictionary) -> Result<()> {
        if !self.fields.is_empty() {
            let fields: Vec<Object> = self.fields.into_iter().map(Object::from).collect();
            self.form.set("Fields", fields);
            catalog.set("AcroForm", doc.try_add_object(self.form)?);
        }
        if !self.layers.is_empty() {
            catalog.set("OCProperties", merge_layers(doc, &self.layers));
        }
        Ok(())
    }
}

fn merge_resources(doc: &Document, form: &mut Dictionary, other: &Dictionary) {
    let Some(theirs) = dict(doc, other, b"DR") else { return };
    let mut ours = dict(doc, form, b"DR").cloned().unwrap_or_default();
    for (kind, _) in theirs {
        let Some(added) = dict(doc, theirs, kind) else { continue };
        let mut list = dict(doc, &ours, kind).cloned().unwrap_or_default();
        for (name, value) in added {
            if !list.has(name) {
                list.set(name.clone(), value.clone());
            }
        }
        ours.set(kind.clone(), list);
    }
    form.set("DR", ours);
}

/// Hidden layers have to stay hidden, so every file's settings are kept.
fn merge_layers(doc: &Document, files: &[Dictionary]) -> Dictionary {
    if let [only] = files {
        return only.clone();
    }
    let list = |dict: &Dictionary, key: &[u8]| {
        dict.get_deref(key, doc).and_then(Object::as_array).cloned().unwrap_or_default()
    };
    let (mut groups, mut settings) = (Vec::new(), Dictionary::new());
    for file in files {
        let all = list(file, b"OCGs");
        let config = dict(doc, file, b"D").cloned().unwrap_or_default();
        for key in [&b"Order"[..], b"AS", b"RBGroups", b"Locked"] {
            append(&mut settings, key, list(&config, key));
        }
        let starts_hidden = config.get(b"BaseState").and_then(Object::as_name).is_ok_and(|state| state == b"OFF");
        let shown = list(&config, b"ON");
        let hidden = if starts_hidden {
            all.iter().filter(|group| !shown.contains(group)).cloned().collect()
        } else {
            list(&config, b"OFF")
        };
        append(&mut settings, b"OFF", hidden);
        groups.extend(all);
    }
    dictionary! { "OCGs" => groups, "D" => settings }
}

fn append(dict: &mut Dictionary, key: &[u8], mut added: Vec<Object>) {
    if added.is_empty() {
        return;
    }
    if let Ok(Object::Array(list)) = dict.get_mut(key) {
        list.append(&mut added);
    } else {
        dict.set(key, added);
    }
}
