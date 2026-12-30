use serde::Deserialize;
use serde_json::json;
use vtracer::{Clustering, ColorImage, Config, FitMode};

use crate::error::{Error, Result};
use crate::job::{Job, Reply};
use crate::raster;

const MAX_PIXELS: f64 = 4_000_000.0;
/// More than this is a file of tens of megabytes that no browser draws.
const MAX_SHAPES: usize = 150_000;

#[derive(Deserialize)]
struct Options {
    mode: Mode,
    curve: Curve,
    speckle: usize,
    precision: i32,
    layers: i32,
    corner: i32,
}

#[derive(Deserialize, PartialEq)]
#[serde(rename_all = "lowercase")]
enum Mode {
    Color,
    Bw,
}

#[derive(Deserialize)]
#[serde(rename_all = "lowercase")]
enum Curve {
    Spline,
    Polygon,
    Pixel,
}

impl Options {
    fn config(&self, width: u32, height: u32) -> Config {
        Config {
            clustering: if self.mode == Mode::Bw { Clustering::Binary } else { Clustering::ColorCluster },
            mode: match self.curve {
                Curve::Spline => FitMode::Spline,
                Curve::Polygon => FitMode::Polygon,
                Curve::Pixel => FitMode::Pixel,
            },
            filter_speckle: self.speckle,
            color_precision: self.precision,
            layer_difference: self.layers,
            corner_threshold: self.corner,
            // A tenth of a pixel is only visible on small drawings.
            path_precision: Some(if width.max(height) > 400 { 1 } else { 2 }),
            optimize: 2,
            ..Config::default()
        }
    }
}

pub fn run(job: &Job) -> Result<Reply> {
    let input = job.input()?;
    let options: Options = job.options()?;
    let image = raster::open(input)?;
    let (width, height) = (image.width(), image.height());
    let image = raster::shrink(image, MAX_PIXELS);
    let (svg, paths) = trace(image, &options, (width, height))?;
    let meta = json!({ "width": width, "height": height, "paths": paths });
    Reply::file(&job.out_dir, format!("{}.svg", input.stem()), svg.as_bytes(), meta)
}

fn trace(image: image::DynamicImage, options: &Options, shown: (u32, u32)) -> Result<(String, usize)> {
    let (width, height) = (image.width(), image.height());
    let pixels = if options.mode == Mode::Bw {
        image::DynamicImage::ImageLuma8(raster::grey_on_white(&image)).into_rgba8()
    } else {
        image.into_rgba8()
    };
    let source = ColorImage { pixels: pixels.into_raw(), width: width as usize, height: height as usize };
    let failed = |_| Error::invalid("This image couldn't be traced. Try other settings");
    let pipeline = options.config(width, height).build().map_err(failed)?;
    let shapes = pipeline.segment(&source).map_err(failed)?;
    if shapes.layers.len() > MAX_SHAPES {
        return Err(Error::invalid("This image has too much detail to trace. Raise the speckle filter or use fewer colours"));
    }
    let doc = pipeline.finish(&shapes).map_err(failed)?;
    let svg = pipeline.writer.write(&doc);
    let body = svg.split_once("<svg").and_then(|(_, rest)| rest.split_once('>')).map_or("", |(_, body)| body);
    let head = format!(
        r#"<svg xmlns="http://www.w3.org/2000/svg" width="{}" height="{}" viewBox="0 0 {width} {height}">"#,
        shown.0, shown.1
    );
    Ok((format!("{head}{}", body.replace('\n', "")), doc.shapes.len()))
}

#[cfg(test)]
mod tests;
