use image::{GrayImage, Luma, imageops};

use super::find;

/// "HELLO WORLD"
const HELLO: [&str; 21] = [
    "#######...#.#.#######",
    "#.....#.###...#.....#",
    "#.###.#...#.#.#.###.#",
    "#.###.#...#.#.#.###.#",
    "#.###.#.#.###.#.###.#",
    "#.....#..###..#.....#",
    "#######.#.#.#.#######",
    ".....................",
    "#.#.#.#..#..#...#..#.",
    ".####...#..#....#...#",
    "...#######.#..#.##...",
    "####.#.##..###.#.###.",
    ".#..####.#.#..###.#.#",
    "........#.#...#...#.#",
    "#######.....#..#.##..",
    "#.....#..##...##.#...",
    "#.###.#.##..#.#######",
    "#.###.#...##.#.#...#.",
    "#.###.#.####.###.#..#",
    "#.....#....###...#.##",
    "#######.##.#.###....#",
];

fn code(module: u32, dark: u8, light: u8) -> GrayImage {
    GrayImage::from_fn(21 * module, 21 * module, |x, y| {
        let is_dark = HELLO[(y / module) as usize].as_bytes()[(x / module) as usize] == b'#';
        Luma([if is_dark { dark } else { light }])
    })
}

fn texts(image: GrayImage) -> Vec<String> {
    find(&image.into()).into_iter().map(|code| code.text).collect()
}

#[test]
fn finds_every_code_and_where_it_is() {
    let mut page = GrayImage::from_pixel(900, 500, Luma([255]));
    imageops::replace(&mut page, &code(8, 0, 255), 40, 60);
    imageops::replace(&mut page, &code(10, 40, 220), 500, 100);
    let codes = find(&page.into());
    assert_eq!(codes.iter().map(|code| code.text.as_str()).collect::<Vec<_>>(), ["HELLO WORLD"; 2]);
    let [left, top] = codes[0].corners[0];
    let [right, bottom] = codes[0].corners[2];
    assert!((left - 40).abs() < 6 && (top - 60).abs() < 6, "{left},{top}");
    assert!((right - 208).abs() < 6 && (bottom - 228).abs() < 6, "{right},{bottom}");
}

#[test]
fn reads_a_sheet_of_codes() {
    let mut page = GrayImage::from_pixel(1000, 760, Luma([255]));
    for index in 0..12 {
        imageops::replace(&mut page, &code(8, 0, 255), 40 + index % 4 * 240, 40 + index / 4 * 240);
    }
    assert_eq!(texts(page).len(), 12);
}

#[test]
fn reads_hard_ones() {
    assert_eq!(texts(code(3, 0, 255)), ["HELLO WORLD"], "no white border");
    assert_eq!(texts(code(8, 255, 0)), ["HELLO WORLD"], "inverted");
    assert_eq!(texts(code(8, 120, 140)), ["HELLO WORLD"], "faint");
    assert_eq!(texts(code(100, 0, 255)), ["HELLO WORLD"], "large");
    let turned = image::DynamicImage::from(code(8, 0, 255)).rotate90().into_luma8();
    assert_eq!(texts(turned), ["HELLO WORLD"], "turned");
}

#[test]
fn finds_nothing_in_a_plain_image() {
    assert!(texts(GrayImage::from_pixel(300, 200, Luma([200]))).is_empty());
    assert!(texts(GrayImage::from_pixel(1, 1, Luma([0]))).is_empty());
}
