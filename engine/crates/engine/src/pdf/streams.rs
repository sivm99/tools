//! Contents that lopdf leaves out when it rebuilds a broken file: it drops the separate objects
//! that say how long a stream is, and the stream then looks empty.

use lopdf::{Document, Object, Stream};

const HEADER: &[u8] = b"%PDF-";
const END: &[u8] = b"endstream";

/// Known to have content, but none was read.
fn is_lost(stream: &Stream, doc: &Document) -> bool {
    let is_empty = || stream.dict.get_deref(b"Length", doc).and_then(Object::as_i64).is_ok_and(|length| length == 0);
    stream.content.is_empty() && stream.start_position.is_some() && !is_empty()
}

/// Reads them from the file itself. False when some can't be found.
pub fn recover(doc: &mut Document, bytes: &[u8]) -> bool {
    let lost: Vec<_> = doc
        .objects
        .iter()
        .filter_map(|(&id, object)| object.as_stream().ok().filter(|stream| is_lost(stream, doc)).map(|_| id))
        .collect();
    if lost.is_empty() {
        return true;
    }
    // In a locked file the positions count from each object, and what is there is still encrypted.
    if doc.was_encrypted() {
        return false;
    }
    let start = bytes.windows(HEADER.len()).position(|part| part == HEADER).unwrap_or(0);
    let body = &bytes[start..];
    lost.into_iter().all(|id| {
        let Ok(stream) = doc.get_object_mut(id).and_then(Object::as_stream_mut) else { return false };
        let Some(data) = stream.start_position.and_then(|at| body.get(at..)) else { return false };
        stream.set_content(until_end(data).to_vec());
        true
    })
}

/// The data up to `endstream` and the line break before it, or all there is when the file is cut off.
fn until_end(data: &[u8]) -> &[u8] {
    let Some(end) = data.windows(END.len()).position(|part| part == END) else { return data };
    let data = &data[..end];
    data.strip_suffix(b"\r\n").or(data.strip_suffix(b"\n")).or(data.strip_suffix(b"\r")).unwrap_or(data)
}

#[cfg(test)]
mod tests {
    use serde_json::json;

    use crate::pdf::testkit::run;

    /// Two pages whose stream lengths are objects of their own, and no index at the end.
    fn cut_off() -> Vec<u8> {
        let mut file = "%PDF-1.4\n1 0 obj\n<</Type/Catalog/Pages 2 0 R>>\nendobj\n\
            2 0 obj\n<</Type/Pages/Count 2/Kids[3 0 R 6 0 R]/MediaBox[0 0 300 500]\
            /Resources<</Font<</F1<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>>>>>>>\nendobj\n"
            .to_owned();
        for (page, word) in [(3, "one"), (6, "two")] {
            let (content, length) = (page + 1, page + 2);
            let text = format!("BT /F1 24 Tf 40 400 Td ({word}) Tj ET");
            file += &format!(
                "{page} 0 obj\n<</Type/Page/Parent 2 0 R/Contents {content} 0 R>>\nendobj\n\
                 {content} 0 obj\n<</Length {length} 0 R>>\nstream\n{text}\nendstream\nendobj\n\
                 {length} 0 obj\n{}\nendobj\n",
                text.len()
            );
        }
        file.into_bytes()
    }

    #[test]
    fn keeps_the_words_of_a_rebuilt_file() {
        let repaired = run("repair", json!({}), &[cut_off()]).unwrap();
        assert_eq!(repaired.texts(), ["one", "two"]);
        assert_eq!((&repaired.meta["wasBroken"], &repaired.meta["lost"]), (&json!(true), &json!(0)));
        let turned = run("rotate", json!({ "angle": 90, "pages": "" }), &[cut_off()]).unwrap();
        assert_eq!(turned.texts(), ["one", "two"]);
    }

    #[test]
    fn says_so_when_a_page_is_gone() {
        let whole = cut_off();
        let at = whole.windows(7).position(|part| part == b"7 0 obj").unwrap();
        let cut = whole[..at].to_vec();
        assert_eq!(run("repair", json!({}), std::slice::from_ref(&cut)).unwrap().meta["lost"], 1);
        let turned = run("rotate", json!({ "angle": 90, "pages": "" }), &[cut]);
        assert_eq!(turned.err().unwrap().code, "damaged");
    }
}
