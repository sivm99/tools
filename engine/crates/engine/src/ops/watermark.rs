use lopdf::dictionary;
use serde::Deserialize;
use serde_json::json;

use crate::error::{Error, Result};
use crate::job::{Job, Reply};
use crate::pdf::content::{Layer, add_resource};
use crate::pdf::frame::{Frame, chain, numbers};
use crate::pdf::text::{CAP_HEIGHT, Line, color, font};
use crate::pdf::{self, pages};

const MAX_TILES: f64 = 1500.0;

#[derive(Deserialize)]
struct Options {
    text: String,
    size: f64,
    opacity: f64,
    /// Clockwise, as on screen.
    angle: f64,
    color: String,
    layout: Layout,
    pages: String,
}

#[derive(Deserialize, Clone, Copy, PartialEq)]
#[serde(rename_all = "lowercase")]
enum Layout {
    Center,
    Tile,
}

pub fn run(job: &Job) -> Result<Reply> {
    let options: Options = job.options()?;
    let line = Line::new(options.text.trim())?;
    if options.text.trim().is_empty() {
        return Err(Error::invalid("Type the text to put on the pages"));
    }
    let mut pdf = pdf::open(job.input()?)?;
    let chosen = pages::select(&options.pages, pdf.pages.len())?;
    let font = pdf.doc.try_add_object(font())?;
    let opacity = options.opacity / 100.0;
    let state = pdf.doc.try_add_object(dictionary! { "Type" => "ExtGState", "ca" => opacity, "CA" => opacity })?;
    let mut layer = Layer::new(&mut pdf.doc);
    for &index in &chosen {
        let page = pdf.pages[index];
        let font = add_resource(layer.doc, page, "Font", font)?;
        let state = add_resource(layer.doc, page, "ExtGState", state)?;
        let frame = Frame::of(layer.doc, page);
        let start = format!("/{state} gs {} rg BT /{font} {} Tf\n", color(&options.color), numbers(&[options.size]));
        layer.draw(page, &format!("{start}{}ET", words(&options, &line, frame)))?;
    }
    pdf.reply(job, "watermarked", json!({ "changed": chosen.len() }))
}

fn words(options: &Options, line: &Line, frame: Frame) -> String {
    let (sin, cos) = (-options.angle.to_radians()).sin_cos();
    let (width, height) = (line.width(options.size), options.size * CAP_HEIGHT);
    let (page_w, page_h) = frame.size();
    let spots = if options.layout == Layout::Center { vec![(0.0, 0.0)] } else { grid(options.size, width, frame) };
    let mut drawing = String::new();
    for (x, y) in spots {
        let turned = chain(
            [1.0, 0.0, 0.0, 1.0, x - width / 2.0, y - height / 2.0],
            [cos, sin, -sin, cos, page_w / 2.0, page_h / 2.0],
        );
        drawing += &format!("{} Tm {} Tj\n", numbers(&chain(turned, frame.matrix())), line.hex());
    }
    drawing
}

/// Centres of the repeated text, around the middle of the page. Every other row is shifted by half.
fn grid(size: f64, width: f64, frame: Frame) -> Vec<(f64, f64)> {
    let (w, h) = frame.size();
    let reach = w.hypot(h) / 2.0;
    let (mut across, mut down) = (width + size * 1.5, size * 3.0);
    let stretch = (4.0 * reach * reach / (across * down) / MAX_TILES).sqrt().max(1.0);
    (across, down) = (across * stretch, down * stretch);
    let (columns, rows) = ((reach / across).ceil() as i32 + 1, (reach / down).ceil() as i32);
    let row = |row: i32| {
        let shift = if row % 2 == 0 { 0.0 } else { across / 2.0 };
        (-columns..=columns).map(move |column| (f64::from(column) * across + shift, f64::from(row) * down))
    };
    let far = reach + width / 2.0;
    (-rows..=rows).flat_map(row).filter(|(x, y)| x.hypot(*y) < far + size).collect()
}
