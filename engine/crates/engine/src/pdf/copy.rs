use std::collections::{HashMap, HashSet};

use lopdf::{Dictionary, Document, Object, ObjectId};

use crate::error::Result;

/// Structure of the whole file, which must not come along with a page.
const LEFT_BEHIND: [&[u8]; 5] = [b"Pages", b"Page", b"Catalog", b"StructTreeRoot", b"StructElem"];

/// Copies objects and everything they need from one document into another.
pub struct Copier<'a> {
    source: &'a Document,
    target: &'a mut Document,
    ids: HashMap<ObjectId, ObjectId>,
    skip: HashSet<ObjectId>,
    queue: Vec<(ObjectId, ObjectId)>,
}

impl<'a> Copier<'a> {
    /// References to anything in `skip` become empty.
    pub fn new(source: &'a Document, target: &'a mut Document, skip: HashSet<ObjectId>) -> Self {
        Self { source, target, ids: HashMap::new(), skip, queue: Vec::new() }
    }

    /// Announces where the caller puts its own copy of `id`.
    pub fn place(&mut self, id: ObjectId) -> Result<ObjectId> {
        let new = self.target.try_new_object_id()?;
        self.ids.insert(id, new);
        Ok(new)
    }

    pub fn reference(&mut self, id: ObjectId) -> Result<Object> {
        if let Some(&new) = self.ids.get(&id) {
            return Ok(new.into());
        }
        let Some(object) = self.source.objects.get(&id) else { return Ok(Object::Null) };
        let stays = object.type_name().is_ok_and(|name| LEFT_BEHIND.contains(&name));
        if stays || self.skip.contains(&id) {
            return Ok(Object::Null);
        }
        let new = self.place(id)?;
        self.queue.push((id, new));
        Ok(new.into())
    }

    /// The same value, with references that work in the target.
    pub fn object(&mut self, object: &Object) -> Result<Object> {
        Ok(match object {
            Object::Reference(id) => self.reference(*id)?,
            Object::Array(list) => Object::Array(list.iter().map(|item| self.object(item)).collect::<Result<_>>()?),
            Object::Dictionary(dict) => self.dict(dict)?.into(),
            Object::Stream(stream) => {
                let mut copy = stream.clone();
                copy.dict = self.dict(&stream.dict)?;
                copy.into()
            }
            other => other.clone(),
        })
    }

    pub fn dict(&mut self, dict: &Dictionary) -> Result<Dictionary> {
        let mut copy = Dictionary::new();
        for (key, value) in dict {
            let mut value = self.object(value)?;
            if let (b"Kids", Object::Array(kids)) = (key.as_slice(), &mut value) {
                kids.retain(|kid| !kid.is_null());
            }
            copy.set(key.clone(), value);
        }
        Ok(copy)
    }

    pub fn add(&mut self, object: impl Into<Object>) -> Result<ObjectId> {
        Ok(self.target.try_add_object(object)?)
    }

    pub fn set(&mut self, id: ObjectId, object: impl Into<Object>) {
        self.target.set_object(id, object);
    }

    /// Copies everything the values handed out so far still refer to.
    pub fn finish(mut self) -> Result<()> {
        while let Some((from, to)) = self.queue.pop() {
            if let Some(object) = self.source.objects.get(&from) {
                let copy = self.object(object)?;
                self.target.set_object(to, copy);
            }
        }
        Ok(())
    }
}
