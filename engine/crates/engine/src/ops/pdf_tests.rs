//! Runs whole jobs on small files and reads the results back.

use lopdf::{Document, Object, dictionary};
use serde_json::{Value, json};

use crate::pdf::dests::annotations;
use crate::pdf::frame::Frame;
use crate::pdf::testkit::*;

fn sample(texts: &[&str]) -> Vec<u8> {
    bytes(text_pages(texts))
}

fn frames(doc: &Document) -> Vec<Frame> {
    doc.page_iter().map(|page| Frame::of(doc, page)).collect()
}

/// A bookmark and a link by name to page 2, a link to page 3, and a field called "name" on page 1.
fn rich() -> Vec<u8> {
    let mut doc = text_pages(&["one", "two", "three"]);
    let pages: Vec<_> = doc.page_iter().collect();
    let mark = doc.new_object_id();
    let outlines = doc.add_object(dictionary! { "Type" => "Outlines", "First" => mark, "Last" => mark, "Count" => 1 });
    let title = Object::string_literal("Second");
    let target = Object::string_literal("there");
    doc.set_object(mark, dictionary! { "Title" => title, "Parent" => outlines, "Dest" => target.clone(), "Next" => mark });
    let rect = || Object::Array([10, 10, 90, 30].map(Object::from).to_vec());
    let by_name = doc.add_object(dictionary! { "Subtype" => "Link", "Rect" => rect(), "Dest" => target.clone() });
    let jump = dictionary! { "S" => "GoTo", "D" => vec![pages[2].into(), "Fit".into()] };
    let by_page = doc.add_object(dictionary! { "Subtype" => "Link", "Rect" => rect(), "A" => jump });
    let field = doc.add_object(dictionary! {
        "Subtype" => "Widget", "FT" => "Tx", "T" => Object::string_literal("name"), "Rect" => rect(), "P" => pages[0],
    });
    let notes: Vec<Object> = vec![by_name.into(), by_page.into(), field.into()];
    doc.get_dictionary_mut(pages[0]).unwrap().set("Annots", notes);
    let names = vec![target, Object::Array(vec![pages[1].into(), "Fit".into()])];
    let form = doc.add_object(dictionary! { "Fields" => vec![field.into()] });
    let catalog = doc.catalog_mut().unwrap();
    catalog.set("Names", dictionary! { "Dests" => dictionary! { "Names" => names } });
    catalog.set("Outlines", outlines);
    catalog.set("AcroForm", form);
    bytes(doc)
}

fn form_names(doc: &Document) -> Vec<Vec<u8>> {
    let form = doc.catalog().unwrap().get_deref(b"AcroForm", doc).unwrap().as_dict().unwrap();
    let fields = form.get(b"Fields").unwrap().as_array().unwrap();
    let name = |field: &Object| doc.dereference(field).unwrap().1.as_dict().unwrap().get(b"T").unwrap().as_str().unwrap().to_vec();
    fields.iter().map(name).collect()
}

#[test]
fn merge_keeps_order_bookmarks_and_fields() {
    let done = run("merge", json!({ "bookmarks": true }), &[rich(), bytes(nested_tree()), rich()]).unwrap();
    assert_eq!(done.name, "file0-merged.pdf");
    assert_eq!(done.meta["pages"], 9);
    assert_eq!(done.texts(), ["one", "two", "three", "one", "two", "three", "one", "two", "three"]);
    let doc = done.doc();
    assert_eq!(frames(&doc)[5].rotate, 90);
    let toc = doc.get_toc().unwrap().toc;
    let found: Vec<_> = toc.iter().map(|entry| (entry.title.as_str(), entry.level, entry.page)).collect();
    assert_eq!(found, [("file0", 1, 1), ("Second", 2, 2), ("file1", 1, 4), ("file2", 1, 7), ("Second", 2, 8)]);
    assert_eq!(form_names(&doc), [b"name".to_vec(), b"name_2".to_vec()]);
}

#[test]
fn split_drops_what_a_part_does_not_use() {
    let done = run("split", json!({ "mode": "ranges", "ranges": "1-2", "every": 1 }), &[rich()]).unwrap();
    assert_eq!((done.name.as_str(), done.texts().len()), ("file0-split.pdf", 2));
    let doc = done.doc();
    let first = doc.page_iter().next().unwrap();
    assert_eq!(annotations(&doc, first).len(), 2, "the link to page 3 is gone");
    assert_eq!(doc.get_toc().unwrap().toc.len(), 1);
    let contents = doc.objects.values().filter(|object| object.as_stream().is_ok()).count();
    assert!(contents <= 4, "page 3 came along");
}

#[test]
fn split_packs_several_parts() {
    let options = |mode: &str| json!({ "mode": mode, "ranges": "1,2-3,1", "every": 2 });
    for (mode, parts) in [("ranges", 3), ("every", 2), ("single", 3)] {
        let done = run("split", options(mode), &[rich()]).unwrap();
        assert_eq!((done.name.as_str(), &done.meta["files"]), ("file0-split.zip", &json!(parts)));
        let mut zip = zip::ZipArchive::new(std::io::Cursor::new(done.bytes)).unwrap();
        assert_eq!(zip.len(), parts);
        let mut part = Vec::new();
        std::io::Read::read_to_end(&mut zip.by_index(1).unwrap(), &mut part).unwrap();
        assert!(!texts(&Document::load_mem(&part).unwrap()).is_empty());
    }
}

#[test]
fn organize_repeats_turns_and_adds_blanks() {
    let done = run("organize", json!({ "pages": "3r90,b,1,1" }), &[rich()]).unwrap();
    assert_eq!(done.texts(), ["three", "", "one", "one"]);
    let doc = done.doc();
    let frames = frames(&doc);
    assert_eq!(frames[0].rotate, 90);
    assert_eq!((frames[1].w, frames[1].h), (500.0, 300.0));
    assert_eq!(form_names(&doc).len(), 1);
    let error = run("organize", json!({ "pages": "4" }), &[rich()]).err().unwrap();
    assert_eq!(error.message, "There is no page 4, this PDF has 3 pages");
}

#[test]
fn rotate_adds_to_the_inherited_turn() {
    let done = run("rotate", json!({ "angle": 270, "pages": "2-" }), &[bytes(nested_tree())]).unwrap();
    assert_eq!(frames(&done.doc()).iter().map(|frame| frame.rotate).collect::<Vec<_>>(), [0, 270, 0]);
}

#[test]
fn crop_follows_what_people_see() {
    let options = json!({ "top": 10, "right": 0, "bottom": 0, "left": 20, "pages": "" });
    let doc = run("crop", options, &[bytes(nested_tree())]).unwrap().doc();
    let frames = frames(&doc);
    assert_eq!([frames[0].x, frames[0].y, frames[0].w, frames[0].h], [60.0, 0.0, 240.0, 450.0]);
    // Turned 90° clockwise, the left side as seen is the bottom of the page, and the top is its left.
    assert_eq!([frames[2].x, frames[2].y, frames[2].w, frames[2].h], [30.0, 100.0, 270.0, 400.0]);
}

fn squeeze(space: &str, grayscale: bool) -> Done {
    let options = json!({ "dpi": 100, "quality": 60, "grayscale": grayscale });
    run("compress", options, &[bytes(image_pages(3, 400, space))]).unwrap()
}

#[test]
fn compress_shrinks_and_shares_pictures() {
    for (space, gray) in [("DeviceRGB", false), ("DeviceGray", false), ("DeviceCMYK", false), ("DeviceRGB", true)] {
        let done = squeeze(space, gray);
        let doc = done.doc();
        let images = doc.get_page_images(doc.page_iter().next().unwrap()).unwrap();
        assert_eq!(images[0].width, 100, "drawn one inch wide at 100 dpi");
        assert_eq!(images[0].color_space.as_deref(), Some(if gray { "DeviceGray" } else { space }));
        let pictures = doc.objects.values().filter(|object| object.as_stream().is_ok_and(|s| s.dict.has(b"Width")));
        assert_eq!(pictures.count(), 1, "the same picture is stored once");
        assert!(done.meta["saved"].as_i64().unwrap() > 0);
    }
}

#[test]
fn compress_never_grows_a_file() {
    let small = squeeze("DeviceRGB", false).bytes;
    let options = json!({ "dpi": 300, "quality": 95, "grayscale": false });
    let done = run("compress", options, std::slice::from_ref(&small)).unwrap();
    assert!(done.bytes.len() <= small.len());
    if done.meta["saved"] == 0 {
        assert_eq!(done.bytes, small);
    }
}

#[test]
fn protect_and_unlock_are_opposites() {
    let locked = run_with("protect", allow(false), &[(&sample(&["secret"]), None)], password("pässword")).unwrap();
    assert!(!locked.bytes.windows(6).any(|part| part == b"secret"));
    let open = |given: Option<&str>| run_with("unlock", json!({}), &[(&locked.bytes, given)], password(""));
    assert_eq!(open(None).err().unwrap().code, "password_needed");
    assert_eq!(open(Some("nope")).err().unwrap().code, "wrong_password");
    let unlocked = open(Some("pässword")).unwrap();
    assert_eq!((unlocked.texts(), &unlocked.meta["wasLocked"]), (vec!["secret".to_owned()], &json!(true)));
    assert_eq!(run("unlock", json!({}), &[unlocked.bytes]).err().unwrap().code, "not_locked");
}

#[test]
fn opens_older_locks() {
    let restricted = lock_rc4(text_pages(&["open"]), "");
    assert_eq!(run("unlock", json!({}), &[restricted]).unwrap().texts(), ["open"]);
    let locked = lock_rc4(text_pages(&["closed"]), "user");
    let turn = json!({ "angle": 90, "pages": "" });
    for given in ["user", "owner"] {
        let done = run_with("rotate", turn.clone(), &[(&locked, Some(given))], password("")).unwrap();
        assert_eq!((done.texts(), &done.meta["wasLocked"]), (vec!["closed".to_owned()], &json!(true)));
    }
}

#[test]
fn repair_finds_the_pages_of_broken_files() {
    let whole = sample(&["one", "two"]);
    let cut = whole[..whole.len() - 60].to_vec();
    let headless = whole[9..].to_vec();
    let mut shifted = whole.clone();
    shifted.splice(15..15, *b"\n% some junk that moves everything\n");
    for (broken, name) in [(cut, "cut"), (headless, "headless"), (shifted, "shifted")] {
        let done = run("repair", json!({}), &[broken]).unwrap();
        assert_eq!(done.texts(), ["one", "two"], "{name}");
        assert_eq!((&done.meta["wasBroken"], &done.meta["pages"]), (&json!(true), &json!(2)));
    }
    let mut rootless = whole.clone();
    rootless.splice(18..18, *b"x");
    assert_eq!(run("repair", json!({}), &[rootless]).unwrap().meta["pages"], 2);
    assert_eq!(run("repair", json!({}), &[whole]).unwrap().meta["wasBroken"], false);
    assert_eq!(run("repair", json!({}), &[b"not a pdf".to_vec()]).err().unwrap().code, "damaged");
}

fn details(strip: bool, title: &str) -> Value {
    json!({ "strip": strip, "title": title, "author": "", "subject": "", "keywords": "" })
}

#[test]
fn metadata_reports_changes_and_clears() {
    let first = run("metadata", details(false, "Größe ₹"), &[sample(&["a"])]).unwrap();
    assert_eq!(first.meta["title"], "");
    let second = run("metadata", details(false, ""), std::slice::from_ref(&first.bytes)).unwrap();
    assert_eq!(second.meta["title"], "Größe ₹");
    let third = run("metadata", details(true, ""), &[second.bytes]).unwrap();
    assert_eq!(third.meta["title"], "Größe ₹");
    assert!(third.doc().trailer.get(b"Info").is_err());
}

#[test]
fn drawing_keeps_the_text_and_refuses_other_scripts() {
    let options = |text: &str| json!({
        "text": text, "size": 40, "opacity": 20, "angle": -35, "color": "#ff0000", "layout": "tile", "pages": "1",
    });
    let done = run("watermark", options("Draft"), &[bytes(nested_tree())]).unwrap();
    assert!(done.texts()[0].contains("one") && done.texts()[0].contains("Draft"));
    assert_eq!(done.texts()[1], "two");
    assert_eq!(run("watermark", options("गोपनीय"), &[sample(&["a"])]).err().unwrap().code, "invalid");
    let numbers = json!({
        "position": "br", "format": "n-of-total", "start": 1, "size": 11, "margin": 28, "color": "#333333", "pages": "2-",
    });
    let done = run("page-numbers", numbers, &[bytes(nested_tree())]).unwrap();
    assert!(done.texts()[1].contains("1 of 2") && done.texts()[2].contains("2 of 2"));
}

#[test]
fn n_up_uses_as_few_sheets_as_needed() {
    let options = |count: usize| json!({ "perSheet": count, "page": "a4", "gap": 12, "border": true });
    for (count, sheets, is_wide) in [(2, 3, true), (4, 2, false), (6, 1, false), (9, 1, false)] {
        let done = run("n-up", options(count), &[sample(&["1", "2", "3", "4", "5"])]).unwrap();
        assert_eq!((&done.meta["pages"], &done.meta["sourcePages"]), (&json!(sheets), &json!(5)));
        let frame = frames(&done.doc())[0];
        assert_eq!(frame.w > frame.h, is_wide, "{count} per sheet");
    }
}
