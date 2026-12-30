use image::{DynamicImage, ImageFormat, Rgba, RgbaImage};
use serde_json::{Value, json};

use crate::error::Result;
use crate::job::Reply;
use crate::testing::Scratch;

fn run(scratch: &Scratch, image: RgbaImage, options: Value) -> Result<Reply> {
    let mut png = std::io::Cursor::new(vec![]);
    DynamicImage::from(image).write_to(&mut png, ImageFormat::Png).unwrap();
    scratch.run("trace", vec![scratch.input("dot.png", &png.into_inner())], options)
}

fn trace(image: RgbaImage, mode: &str, curve: &str) -> (String, Reply) {
    let scratch = Scratch::new();
    let options = json!({ "mode": mode, "curve": curve, "speckle": 4, "precision": 6, "layers": 16, "corner": 60 });
    let reply = run(&scratch, image, options).unwrap();
    (String::from_utf8(reply.bytes()).unwrap(), reply)
}

fn dot(size: u32, back: Rgba<u8>) -> RgbaImage {
    let middle = size as f32 / 2.0;
    RgbaImage::from_fn(size, size, |x, y| {
        let inside = (x as f32 - middle).hypot(y as f32 - middle) < middle * 0.7;
        if inside { Rgba([200, 30, 30, 255]) } else { back }
    })
}

#[test]
fn draws_paths_with_a_view_box() {
    for curve in ["spline", "polygon", "pixel"] {
        let (svg, reply) = trace(dot(100, Rgba([255; 4])), "color", curve);
        let head = r#"<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100">"#;
        assert!(svg.starts_with(head) && svg.ends_with("</svg>"), "{svg}");
        assert_eq!(reply.meta, json!({ "width": 100, "height": 100, "paths": 2 }), "{svg}");
        assert_eq!(reply.files[0].name, "dot.svg");
        assert!(svg.len() < 3000, "{curve}: {}", svg.len());
    }
}

#[test]
fn leaves_transparent_parts_empty() {
    for mode in ["color", "bw"] {
        let (svg, reply) = trace(dot(100, Rgba([0; 4])), mode, "spline");
        assert_eq!(reply.meta["paths"], 1, "{svg}");
    }
}

#[test]
fn shrinks_large_images_but_keeps_their_size() {
    let (svg, reply) = trace(dot(3000, Rgba([255; 4])), "bw", "spline");
    assert!(svg.contains(r#"width="3000" height="3000" viewBox="0 0 2000 2000""#));
    assert_eq!(reply.meta["width"], 3000);
}

#[test]
fn refuses_noise() {
    let noise = RgbaImage::from_fn(700, 700, |x, y| {
        let value = (x * 7919 + y * 104_729).wrapping_mul(2_654_435_761).to_le_bytes();
        Rgba([value[1], value[2], value[3], 255])
    });
    let options = json!({ "mode": "color", "curve": "pixel", "speckle": 0, "precision": 8, "layers": 0, "corner": 60 });
    let error = run(&Scratch::new(), noise, options).err().unwrap();
    assert!(error.message.contains("too much detail"), "{}", error.message);
}
