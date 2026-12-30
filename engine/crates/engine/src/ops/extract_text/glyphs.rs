//! Collects the glyphs of a page into spans: pieces of one line without a wide gap.

use hayro::hayro_interpret::font::{Glyph, GlyphRun, PositionedGlyph};
use hayro::hayro_interpret::hayro_cmap::{BfString, WritingMode};
use hayro::hayro_interpret::{BlendMode, ClipPath, Device, DrawMode, DrawProps, Image, ImageDrawProps, SoftMask};
use hayro::kurbo::{Affine, BezPath, Point, Rect, Vec2};

use super::bidi;

/// All in em.
const WORD_GAP: f64 = 0.15;
const SPAN_GAP: f64 = 1.2;
const BASELINE_DRIFT: f64 = 0.25;
const DOUBLED: f64 = 0.12;

/// `x` runs along the text and `y` across it, whatever way the text is turned.
pub struct Span {
    pub text: String,
    /// Direction of the text in whole degrees.
    pub angle: i32,
    pub x0: f64,
    pub x1: f64,
    pub y: f64,
    pub size: f64,
    last_x: f64,
    space: bool,
}

struct Placed {
    text: String,
    angle: i32,
    x: f64,
    y: f64,
    advance: f64,
    size: f64,
}

pub struct Collector {
    pub spans: Vec<Span>,
    page: Rect,
    last_run: Option<(String, Point)>,
}

impl Collector {
    pub fn new(page: Rect) -> Self {
        Self { spans: vec![], page, last_run: None }
    }

    /// Bold is often faked by drawing the same text twice, a hair apart.
    fn is_doubled(&mut self, glyphs: &[PositionedGlyph], transform: Affine) -> bool {
        let Some(first) = glyphs.first() else { return true };
        let place = transform * first.transform();
        let start = place * Point::ZERO;
        let near = (place * Point::new(0.0, 1000.0 * DOUBLED) - start).hypot();
        let text: String = glyphs.iter().filter_map(|glyph| unicode(glyph)).collect();
        let doubled = self.last_run.as_ref().is_some_and(|(last, at)| *last == text && at.distance(start) < near);
        self.last_run = Some((text, start));
        doubled
    }

    fn add(&mut self, glyph: Placed) {
        if glyph.text.trim().is_empty() {
            if let Some(span) = self.spans.last_mut() {
                span.space = true;
            }
            return;
        }
        match self.spans.last_mut() {
            Some(span) if span.takes(&glyph) => span.push(glyph),
            _ => self.spans.push(Span::new(glyph)),
        }
    }
}

impl Span {
    fn new(glyph: Placed) -> Self {
        Self {
            text: glyph.text,
            angle: glyph.angle,
            x0: glyph.x,
            x1: glyph.x + glyph.advance,
            y: glyph.y,
            size: glyph.size,
            last_x: glyph.x,
            space: false,
        }
    }

    fn takes(&self, glyph: &Placed) -> bool {
        let size = self.size.max(glyph.size);
        let gap = (glyph.x - self.x1) / size;
        let back = if glyph.text.chars().any(bidi::is_rtl) { (glyph.x - self.last_x) / size > -0.1 } else { gap > -0.5 };
        self.angle == glyph.angle && (glyph.y - self.y).abs() < BASELINE_DRIFT * size && back && gap < SPAN_GAP
    }

    fn push(&mut self, glyph: Placed) {
        let size = self.size.max(glyph.size);
        if (glyph.x - self.last_x).abs() < DOUBLED * size && glyph.advance > 0.0 && self.text.ends_with(&glyph.text) {
            return;
        }
        if self.space || glyph.x - self.x1 > WORD_GAP * size {
            self.text.push(' ');
        }
        self.text.push_str(&glyph.text);
        self.x1 = self.x1.max(glyph.x + glyph.advance);
        self.last_x = glyph.x;
        self.size = size;
        self.space = false;
    }
}

fn place(glyph: &PositionedGlyph, transform: Affine, vertical: bool, page: Rect) -> Option<Placed> {
    let text = unicode(glyph)?;
    let full = transform * glyph.transform();
    let origin = full * Point::ZERO;
    let along = full * Point::new(1.0, 0.0) - origin;
    let up = full * Point::new(0.0, 1.0) - origin;
    let size = up.hypot() * 1000.0;
    let direction = if vertical { -up } else { along };
    if !(size > 0.3 && direction.hypot() > 0.0 && page.inflate(1.0, 1.0).contains(origin)) {
        return None;
    }
    let units = match &**glyph {
        Glyph::Outline(outline) => outline.advance_width(),
        Glyph::Type3(drawn) => drawn.advance_width(),
    };
    let advance = if vertical { size } else { along.hypot() * f64::from(units.unwrap_or(500.0)).clamp(0.0, 5000.0) };
    let angle = direction.atan2().to_degrees().round().rem_euclid(360.0);
    let axis = Vec2::from_angle(angle.to_radians());
    let at = origin.to_vec2();
    Some(Placed { text, angle: angle as i32, x: at.dot(axis), y: axis.cross(at), advance, size })
}

fn unicode(glyph: &Glyph) -> Option<String> {
    let raw = match glyph.as_unicode()? {
        BfString::Char(char) => char.to_string(),
        BfString::String(text) => text,
    };
    let clean: String = raw.chars().filter_map(readable).collect();
    let several = clean.chars().nth(1).is_some();
    // Lines are put together in the order seen, and turned around later.
    let text = if several && clean.chars().all(bidi::is_rtl) { clean.chars().rev().collect() } else { ligatures(clean) };
    (!text.is_empty()).then_some(text)
}

fn readable(char: char) -> Option<char> {
    match char {
        '\u{ad}' => Some('-'),
        // Symbol and Wingdings bullets.
        '\u{f0b7}' | '\u{f0a7}' | '\u{f076}' => Some('•'),
        '\u{e000}'..='\u{f8ff}' | '\u{fffd}' | '\u{200b}' | '\u{feff}' => None,
        char if char.is_whitespace() => Some(' '),
        char if char.is_control() => None,
        char => Some(char),
    }
}

fn ligatures(text: String) -> String {
    const PLAIN: [&str; 7] = ["ff", "fi", "fl", "ffi", "ffl", "st", "st"];
    if !text.contains(|char| ('\u{fb00}'..='\u{fb06}').contains(&char)) {
        return text;
    }
    let plain = |char: char| (char as usize).checked_sub(0xfb00).and_then(|index| PLAIN.get(index));
    text.chars().map(|char| plain(char).map_or_else(|| char.to_string(), ToString::to_string)).collect()
}

impl Device<'_> for Collector {
    fn draw_glyph_run(&mut self, run: &GlyphRun<'_, '_>, props: DrawProps<'_>, _: &DrawMode) {
        if self.is_doubled(run.glyphs(), props.transform) {
            return;
        }
        let vertical = matches!(run.writing_mode(), WritingMode::Vertical);
        for glyph in run.glyphs() {
            if let Some(placed) = place(glyph, props.transform, vertical, self.page) {
                self.add(placed);
            }
        }
    }
    fn draw_path(&mut self, _: &BezPath, _: DrawProps<'_>, _: &DrawMode) {}
    fn push_clip_path(&mut self, _: &ClipPath) {}
    fn push_transparency_group(&mut self, _: f32, _: Option<SoftMask<'_>>, _: BlendMode, _: bool, _: bool) {}
    fn draw_image(&mut self, _: Image<'_, '_>, _: ImageDrawProps<'_>) {}
    fn pop_clip(&mut self) {}
    fn pop_transparency_group(&mut self) {}
}
