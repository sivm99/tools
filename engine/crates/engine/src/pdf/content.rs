use std::collections::HashMap;

use lopdf::content::Content;
use lopdf::{Dictionary, Document, Object, ObjectId, Stream};

use super::MAX_STREAM;
use crate::error::Result;

/// Draws on top of pages. Pages that get the same drawing share one stream.
pub struct Layer<'a> {
    pub doc: &'a mut Document,
    streams: HashMap<Vec<u8>, ObjectId>,
}

impl<'a> Layer<'a> {
    pub fn new(doc: &'a mut Document) -> Self {
        Self { doc, streams: HashMap::new() }
    }

    /// Adds `drawing` after the page's own content, unaffected by the state that content leaves behind.
    pub fn draw(&mut self, page: ObjectId, drawing: &str) -> Result<()> {
        let (missing, open) = balance(self.doc, page);
        let before = self.stream("q\n".repeat(missing + 1).into_bytes())?;
        let after = self.stream(format!("{}q\n{drawing}\nQ\n", "\nQ".repeat(open + 1) + "\n").into_bytes())?;
        let mut contents: Vec<Object> = vec![before.into()];
        contents.extend(self.doc.get_page_contents(page).into_iter().map(Object::from));
        contents.push(after.into());
        self.doc.get_dictionary_mut(page)?.set("Contents", contents);
        Ok(())
    }

    fn stream(&mut self, content: Vec<u8>) -> Result<ObjectId> {
        if let Some(&id) = self.streams.get(&content) {
            return Ok(id);
        }
        let mut stream = Stream::new(Dictionary::new(), content.clone());
        stream.compress()?;
        let id = self.doc.try_add_object(stream)?;
        self.streams.insert(content, id);
        Ok(id)
    }
}

/// How many `q` the content lacks at its start, and how many it leaves open at its end.
fn balance(doc: &Document, page: ObjectId) -> (usize, usize) {
    let content = doc.get_page_content_with_limit(page, MAX_STREAM).unwrap_or_default();
    let (mut missing, mut open) = (0, 0);
    for operation in Content::decode_iter(&content).flatten() {
        match operation.operator.as_str() {
            "q" => open += 1,
            "Q" if open == 0 => missing += 1,
            "Q" => open -= 1,
            _ => {}
        }
    }
    (missing, open)
}

/// Makes `value` usable from the page's content and returns its name there.
pub fn add_resource(doc: &mut Document, page: ObjectId, kind: &str, value: ObjectId) -> Result<String> {
    let resources = child(doc, page, "Resources")?;
    let list = child(doc, resources, kind)?;
    let list = doc.get_dictionary_mut(list)?;
    let is_free = |name: &String| match list.get(name.as_bytes()) {
        Ok(taken) => taken.as_reference().is_ok_and(|id| id == value),
        Err(_) => true,
    };
    let name = (0..).map(|number| format!("Tools{number}")).find(is_free).unwrap_or_default();
    list.set(name.as_str(), value);
    Ok(name)
}

/// The dictionary under `key`, moved into an object of its own or created when needed.
fn child(doc: &mut Document, owner: ObjectId, key: &str) -> Result<ObjectId> {
    let value = doc.get_dictionary(owner)?.get(key.as_bytes()).cloned().unwrap_or(Object::Null);
    if let Ok((Some(id), Object::Dictionary(_))) = doc.dereference(&value) {
        return Ok(id);
    }
    let dict = if let Object::Dictionary(inline) = value { inline } else { Dictionary::new() };
    let id = doc.try_add_object(dict)?;
    doc.get_dictionary_mut(owner)?.set(key, id);
    Ok(id)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::pdf::testkit;

    #[test]
    fn closes_what_the_page_left_open() {
        let mut doc = testkit::text_pages(&["a"]);
        let page = doc.page_iter().next().unwrap();
        let content = doc.get_page_contents(page)[0];
        doc.set_object(content, Stream::new(Dictionary::new(), b"Q q 2 0 0 2 0 0 cm q".to_vec()));
        Layer::new(&mut doc).draw(page, "0 0 9 9 re f").unwrap();
        let written = String::from_utf8(doc.get_page_content(page)).unwrap();
        let words: Vec<_> = written.split_whitespace().collect();
        assert!(words.starts_with(&["q", "q", "Q", "q"]), "{written}");
        assert!(words.ends_with(&["Q", "Q", "Q", "q", "0", "0", "9", "9", "re", "f", "Q"]), "{written}");
    }

    #[test]
    fn reuses_a_name_for_the_same_object_only() {
        let mut doc = testkit::text_pages(&["a"]);
        let page = doc.page_iter().next().unwrap();
        let [one, two] = [1, 2].map(|_| doc.add_object(Dictionary::new()));
        assert_eq!(add_resource(&mut doc, page, "ExtGState", one).unwrap(), "Tools0");
        assert_eq!(add_resource(&mut doc, page, "ExtGState", one).unwrap(), "Tools0");
        assert_eq!(add_resource(&mut doc, page, "ExtGState", two).unwrap(), "Tools1");
    }
}
