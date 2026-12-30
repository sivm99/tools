use lopdf::{Dictionary, dictionary};
use serde_json::{Value, json};

use crate::testing::{Scratch, bytes, pdf};

fn read(contents: &[&str], page: &Dictionary) -> (String, Value) {
    let scratch = Scratch::new();
    let input = scratch.input("a.pdf", &bytes(&mut pdf(contents, page)));
    let reply = scratch.run("extract-text", vec![input], json!({ "pages": "" })).unwrap();
    assert_eq!(reply.files[0].name, "a.txt");
    (String::from_utf8(reply.bytes()).unwrap(), reply.meta)
}

fn text(content: &str) -> String {
    read(&[content], &Dictionary::new()).0
}

fn at(x: u32, y: u32, text: &str) -> String {
    format!("BT /F 10 Tf {x} {y} Td ({text}) Tj ET\n")
}

#[test]
fn puts_spaces_lines_and_paragraphs_where_they_look() {
    let content = "BT /F 10 Tf 50 700 Td [(Hel) 20 (lo) -300 (wor) -30 (ld)] TJ 0 -12 Td (second line) Tj \
                   0 -12 Td (third line) Tj 0 -30 Td (new paragraph) Tj ET";
    assert_eq!(text(content), "Hello world\nsecond line\nthird line\n\nnew paragraph");
}

#[test]
fn orders_lines_by_place_and_not_by_file_order() {
    let content = [at(50, 600, "last"), at(50, 700, "first"), at(300, 650, "right"), at(50, 650, "left")].concat();
    assert_eq!(text(&content), "first\n\nleft\tright\n\nlast");
}

#[test]
fn reads_columns_one_after_the_other_and_tables_by_row() {
    let line = "a line of words that fills its column";
    let mut columns = at(50, 760, "A title that runs over both of the columns of this page and a bit further than that, so wide");
    let mut table = String::new();
    for row in 0..5 {
        columns += &at(50, 700 - row * 12, &format!("L{row} {line}"));
        columns += &at(300, 700 - row * 12, &format!("R{row} {line}"));
        table += &(at(50, 700 - row * 12, &format!("item {row}")) + &at(300, 700 - row * 12, &format!("{row}.00")));
    }
    let columns = text(&columns);
    let place = |needle: &str| columns.find(needle).unwrap();
    assert!(place("title") < place("L0") && place("L4") < place("R0"), "{columns}");
    assert_eq!(text(&table), "item 0\t0.00\nitem 1\t1.00\nitem 2\t2.00\nitem 3\t3.00\nitem 4\t4.00");
}

#[test]
fn drops_the_second_copy_of_faked_bold() {
    let twice = at(50, 700, "Bold") + "BT /F 10 Tf 50.3 700 Td (Bold) Tj ET " + "BT 2 Tr /F 10 Tf 50 650 Td (outlined) Tj ET";
    assert_eq!(text(&twice), "Bold\n\noutlined");
}

#[test]
fn reads_turned_pages_and_turned_text() {
    let turned = dictionary! { "Rotate" => 90 };
    let content = "BT /F 10 Tf 0 1 -1 0 300 100 Tm (up the page) Tj 0 -12 Td (next line) Tj ET";
    assert_eq!(read(&[content], &turned).0, "up the page\nnext line");
    assert_eq!(text(&(at(50, 700, "a normal longer line") + content)), "a normal longer line\n\nup the page\nnext line");
}

#[test]
fn keeps_raised_text_on_its_line() {
    let content = "BT /F 12 Tf 50 700 Td (E = mc) Tj /F 7 Tf 4 Ts (2) Tj 0 Ts /F 12 Tf ( holds) Tj ET";
    assert_eq!(text(content), "E = mc2 holds");
}

#[test]
fn separates_pages_and_counts() {
    let (text, meta) = read(&[&at(50, 700, "one two"), &at(50, 700, "three")], &Dictionary::new());
    assert_eq!(text, "one two\n\u{c}\nthree");
    assert_eq!(meta, json!({ "pages": 2, "words": 3, "characters": 12 }));
    let (text, meta) = read(&["0 0 100 100 re f"], &Dictionary::new());
    assert_eq!((text.as_str(), &meta["scanned"]), ("", &json!(true)));
}

#[test]
fn leaves_out_text_outside_the_page() {
    assert_eq!(text(&(at(50, 700, "seen") + &at(50, 900, "hidden"))), "seen");
}
