use image::codecs::jpeg::JpegEncoder;
use image::{ImageEncoder, ImageFormat, Rgb, RgbImage, Rgba, RgbaImage};
use serde_json::{Value, json};

use crate::raster;
use crate::testing::Scratch;

fn options(page: &str, margin: u32, fit: &str) -> Value {
    json!({ "page": page, "orientation": "auto", "margin": margin, "fit": fit })
}

/// Red, green, blue and yellow quarters.
fn quarters(width: u32, height: u32) -> RgbImage {
    RgbImage::from_fn(width, height, |x, y| match (x < width / 2, y < height / 2) {
        (true, true) => Rgb([220, 0, 0]),
        (false, true) => Rgb([0, 200, 0]),
        (true, false) => Rgb([0, 0, 220]),
        (false, false) => Rgb([220, 200, 0]),
    })
}

fn jpeg(orientation: u8) -> Vec<u8> {
    let mut bytes = vec![];
    let mut encoder = JpegEncoder::new_with_quality(&mut bytes, 95);
    let exif = [b"II*\0\x08\0\0\0\x01\0\x12\x01\x03\0\x01\0\0\0".as_slice(), &[orientation, 0, 0, 0, 0, 0, 0, 0]].concat();
    encoder.set_exif_metadata(exif).unwrap();
    quarters(80, 40).write_with_encoder(encoder).unwrap();
    bytes
}

fn encoded(image: impl Into<image::DynamicImage>, format: ImageFormat) -> Vec<u8> {
    let mut bytes = std::io::Cursor::new(vec![]);
    image.into().write_to(&mut bytes, format).unwrap();
    bytes.into_inner()
}

/// The PDF of one image, drawn at one pixel per point.
fn drawn(scratch: &Scratch, name: &str, bytes: &[u8], options: Value) -> RgbImage {
    let reply = scratch.run("images-to-pdf", vec![scratch.input(name, bytes)], options).unwrap();
    let pdf = scratch.input("made.pdf", &reply.bytes());
    let options = json!({ "format": "png", "dpi": 72, "quality": 90, "pages": "" });
    let png = scratch.run("pdf-to-images", vec![pdf], options).unwrap().bytes();
    image::load_from_memory(&png).unwrap().into_rgb8()
}

fn near(a: Rgb<u8>, b: Rgb<u8>) -> bool {
    a.0.iter().zip(b.0).all(|(a, b)| a.abs_diff(b) < 30)
}

#[test]
fn honours_every_exif_orientation() {
    for orientation in 1..=8 {
        let scratch = Scratch::new();
        let bytes = jpeg(orientation);
        let expected = raster::open(&scratch.input("a.jpg", &bytes)).unwrap().into_rgb8();
        let page = drawn(&scratch, "a.jpg", &bytes, options("fit", 0, "contain"));
        assert_eq!(page.width() > page.height(), orientation < 5, "{orientation}");
        for (u, v) in [(1, 1), (3, 1), (1, 3), (3, 3)] {
            let pick = |image: &RgbImage| *image.get_pixel(image.width() * u / 4, image.height() * v / 4);
            assert!(near(pick(&page), pick(&expected)), "orientation {orientation} at {u},{v}");
        }
    }
}

#[test]
fn embeds_jpegs_without_their_exif_and_names_the_file() {
    let scratch = Scratch::new();
    let bytes = jpeg(6);
    let one = scratch.run("images-to-pdf", vec![scratch.input("cat.jpg", &bytes)], options("a4", 24, "contain")).unwrap();
    let clean = crate::jpeg_privacy::strip(&bytes).unwrap();
    let holds = |wanted: &[u8]| one.bytes().windows(wanted.len()).any(|part| part == wanted);
    assert!(clean.len() < bytes.len() && holds(&clean));
    assert!(!holds(b"Exif\0\0"));
    assert_eq!(one.files[0].name, "cat.pdf");
    let inputs = vec![scratch.input("a.jpg", &bytes), scratch.input("b.jpg", &bytes)];
    let two = scratch.run("images-to-pdf", inputs, options("a4", 24, "contain")).unwrap();
    assert_eq!((two.files[0].name.as_str(), &two.meta), ("images.pdf", &json!({ "pages": 2 })));
}

#[test]
fn sizes_pages() {
    let scratch = Scratch::new();
    let bytes = jpeg(1);
    let size = |options| drawn(&scratch, "a.jpg", &bytes, options).dimensions();
    assert_eq!(size(options("fit", 10, "contain")), (80, 50));
    assert_eq!(size(options("a4", 24, "contain")), (842, 595));
    let portrait = json!({ "page": "letter", "orientation": "portrait", "margin": 24, "fit": "contain" });
    assert_eq!(size(portrait), (612, 792));
}

#[test]
fn covers_the_area_inside_the_margins_only() {
    let scratch = Scratch::new();
    let page = drawn(&scratch, "a.jpg", &jpeg(1), options("a4", 50, "cover"));
    let white = Rgb([255, 255, 255]);
    assert!(near(*page.get_pixel(40, 300), white) && near(*page.get_pixel(400, 40), white));
    assert!(near(*page.get_pixel(60, 60), Rgb([220, 0, 0])) && near(*page.get_pixel(780, 540), Rgb([220, 200, 0])));
}

#[test]
fn keeps_transparency_and_takes_every_format() {
    let scratch = Scratch::new();
    let clear = RgbaImage::from_fn(40, 40, |x, _| if x < 20 { Rgba([0, 0, 0, 0]) } else { Rgba([200, 0, 0, 255]) });
    for (format, name) in [(ImageFormat::Png, "a.png"), (ImageFormat::WebP, "a.webp"), (ImageFormat::Gif, "a.gif")] {
        let page = drawn(&scratch, name, &encoded(clear.clone(), format), options("fit", 0, "contain"));
        assert!(near(*page.get_pixel(7, 15), Rgb([255, 255, 255])), "{name}");
        assert!(near(*page.get_pixel(22, 15), Rgb([200, 0, 0])), "{name}");
    }
    let page = drawn(&scratch, "a.bmp", &encoded(quarters(40, 40), ImageFormat::Bmp), options("fit", 0, "contain"));
    assert!(near(*page.get_pixel(7, 7), Rgb([220, 0, 0])));
}

#[test]
fn names_the_broken_image() {
    let scratch = Scratch::new();
    let mut cut = encoded(quarters(300, 300), ImageFormat::Png);
    cut.truncate(cut.len() / 2);
    for broken in [cut.as_slice(), b"not an image", b""] {
        let inputs = vec![scratch.input("fine.jpg", &jpeg(1)), scratch.input("bad.png", broken)];
        let error = scratch.run("images-to-pdf", inputs, options("a4", 24, "contain")).err().unwrap();
        assert_eq!((error.code, error.message.as_str()), ("damaged", "bad.png is damaged or isn't an image"));
    }
}

#[test]
fn refuses_huge_canvases() {
    let scratch = Scratch::new();
    let mut bmp = encoded(quarters(2, 2), ImageFormat::Bmp);
    bmp[18..22].copy_from_slice(&30_000u32.to_le_bytes());
    bmp[22..26].copy_from_slice(&30_000u32.to_le_bytes());
    let error = raster::open(&scratch.input("bomb.bmp", &bmp)).err().unwrap();
    assert_eq!(error.message, "bomb.bmp is too large. The limit is 100 megapixels");
}
