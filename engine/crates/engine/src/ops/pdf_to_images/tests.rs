use std::io::Cursor;

use image::Rgb;
use lopdf::{Dictionary, dictionary};
use serde_json::{Value, json};
use zip::ZipArchive;

use crate::testing::{Scratch, bytes, locked, pdf};

const RED: &str = "1 0 0 rg 0 700 100 100 re f";

fn options(format: &str, dpi: u32, pages: &str) -> Value {
    json!({ "format": format, "dpi": dpi, "quality": 85, "pages": pages })
}

#[test]
fn draws_one_page_on_white() {
    let scratch = Scratch::new();
    let input = scratch.input("a.b.pdf", &bytes(&mut pdf(&[RED], &Dictionary::new())));
    let reply = scratch.run("pdf-to-images", vec![input], options("png", 144, "")).unwrap();
    assert_eq!(reply.files[0].name, "a.b.png");
    assert_eq!(reply.meta, json!({ "pages": 1, "width": 1200, "height": 1600 }));
    let image = image::load_from_memory(&reply.bytes()).unwrap().into_rgb8();
    assert_eq!((*image.get_pixel(50, 50), *image.get_pixel(600, 800)), (Rgb([255, 0, 0]), Rgb([255, 255, 255])));
}

#[test]
fn zips_several_pages_under_their_numbers() {
    let scratch = Scratch::new();
    let input = scratch.input("a.pdf", &bytes(&mut pdf(&[RED; 12], &Dictionary::new())));
    let reply = scratch.run("pdf-to-images", vec![input], options("jpeg", 72, "2,10-12")).unwrap();
    assert_eq!((reply.files[0].name.as_str(), &reply.meta["pages"]), ("a.zip", &json!(4)));
    let mut zip = ZipArchive::new(Cursor::new(reply.bytes())).unwrap();
    let names: Vec<String> = (0..4).map(|index| zip.by_index(index).unwrap().name().unwrap().into_owned()).collect();
    assert_eq!(names, ["a-02.jpg", "a-10.jpg", "a-11.jpg", "a-12.jpg"]);
}

#[test]
fn lowers_the_dpi_of_huge_pages() {
    let scratch = Scratch::new();
    let huge = dictionary! { "MediaBox" => vec![0.into(), 0.into(), 14_400.into(), 7_200.into()] };
    let input = scratch.input("a.pdf", &bytes(&mut pdf(&[RED], &huge)));
    let reply = scratch.run("pdf-to-images", vec![input], options("jpeg", 300, "")).unwrap();
    let (width, height) = (reply.meta["width"].as_f64().unwrap(), reply.meta["height"].as_f64().unwrap());
    assert!((width * height - 4e7).abs() < 1e5 && (width / height - 2.0).abs() < 0.01, "{width} x {height}");
}

#[test]
fn asks_for_the_password() {
    let scratch = Scratch::new();
    let bytes = locked(pdf(&[RED], &Dictionary::new()), "open");
    let run = |password: Option<&str>| {
        let mut input = scratch.input("a.pdf", &bytes);
        input.password = password.map(Into::into);
        scratch.run("pdf-to-images", vec![input], options("png", 72, "")).map_err(|error| error.code)
    };
    assert_eq!(run(None).err(), Some("password_needed"));
    assert_eq!(run(Some("no")).err(), Some("wrong_password"));
    assert_eq!(run(Some("open")).unwrap().meta["pages"], 1);
}

#[test]
fn reports_damaged_files() {
    let scratch = Scratch::new();
    for broken in [b"".as_slice(), b"%PDF-1.7\nnothing here", &[0xff; 4000]] {
        let input = scratch.input("a.pdf", broken);
        assert_eq!(scratch.run("pdf-to-images", vec![input], options("png", 72, "")).err().unwrap().code, "damaged");
    }
}
