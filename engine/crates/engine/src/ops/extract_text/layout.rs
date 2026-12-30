//! Puts spans in reading order: columns first, then lines, with a blank line between paragraphs.

use std::collections::HashMap;

use super::bidi;
use super::glyphs::Span;

/// Past this a page is a drawing or a trap, and looking for columns takes too long.
const MAX_FOR_COLUMNS: usize = 5000;
/// In em.
const MIN_COLUMN: f64 = 10.0;
const TAB_GAP: f64 = 1.5;

pub fn text(spans: Vec<Span>) -> String {
    let mut turned: HashMap<i32, Vec<Span>> = HashMap::new();
    for span in spans {
        turned.entry(span.angle).or_default().push(span);
    }
    let mut groups: Vec<(i32, Vec<Span>)> = turned.into_iter().collect();
    groups.sort_by_key(|(angle, spans)| (std::cmp::Reverse(spans.iter().map(|span| span.text.len()).sum::<usize>()), *angle));
    let mut blocks = vec![];
    for (_, mut spans) in groups {
        spans.sort_by(|a, b| a.y.total_cmp(&b.y));
        read(spans, &mut blocks);
    }
    blocks.join("\n\n")
}

/// `spans` run from top to bottom.
fn read(mut spans: Vec<Span>, blocks: &mut Vec<String>) {
    if spans.is_empty() {
        return;
    }
    let Some(columns) = find_columns(&spans) else {
        blocks.push(lines(spans));
        return;
    };
    let after = spans.split_off(columns.end);
    let beside = spans.split_off(columns.start);
    let (left, right): (Vec<Span>, Vec<Span>) = beside.into_iter().partition(|span| span.x0 < columns.edge);
    for part in [spans, left, right, after] {
        read(part, blocks);
    }
}

struct Columns {
    start: usize,
    end: usize,
    /// Just left of the right column.
    edge: f64,
}

fn find_columns(spans: &[Span]) -> Option<Columns> {
    if spans.len() < 6 || spans.len() > MAX_FOR_COLUMNS {
        return None;
    }
    let em = median(spans.iter().map(|span| span.size));
    left_edges(spans, em)
        .into_iter()
        .flat_map(|edge| free_stretches(spans, edge, em))
        .filter(|columns| are_prose(&spans[columns.start..columns.end], columns.edge, em))
        .max_by_key(|columns| columns.end - columns.start)
}

/// The places where most spans start.
fn left_edges(spans: &[Span], em: f64) -> Vec<f64> {
    let mut votes: HashMap<i64, (usize, f64)> = HashMap::new();
    for span in spans {
        let vote = votes.entry((span.x0 / em * 2.0).round() as i64).or_insert((0, f64::MAX));
        *vote = (vote.0 + 1, vote.1.min(span.x0));
    }
    let mut edges: Vec<(usize, f64)> = votes.into_values().filter(|(count, _)| *count >= 3).collect();
    edges.sort_by(|a, b| b.0.cmp(&a.0).then(a.1.total_cmp(&b.1)));
    edges.into_iter().take(20).map(|(_, x)| x - em * 0.3).collect()
}

/// The stretches of the page where nothing crosses `edge`.
fn free_stretches(spans: &[Span], edge: f64, em: f64) -> Vec<Columns> {
    let mut stretches = vec![];
    let mut start = 0;
    for (index, span) in spans.iter().enumerate() {
        if span.x0 < edge && span.x1 > edge - em * 0.5 {
            stretches.push(Columns { start, end: index, edge });
            start = index + 1;
        }
    }
    stretches.push(Columns { start, end: spans.len(), edge });
    stretches
}

/// Tables have gutters too, but their cells are short. Those are read row by row.
fn are_prose(spans: &[Span], edge: f64, em: f64) -> bool {
    let (left, right): (Vec<&Span>, Vec<&Span>) = spans.iter().partition(|span| span.x0 < edge);
    let bounds = |side: &[&Span]| (side.first().map_or(0.0, |span| span.y), side.last().map_or(0.0, |span| span.y));
    let is_prose = |side: &[&Span]| {
        let from = side.iter().map(|span| span.x0).fold(f64::MAX, f64::min);
        let to = side.iter().map(|span| span.x1).fold(f64::MIN, f64::max);
        let typical = median(side.iter().map(|span| span.x1 - span.x0));
        side.len() >= 3 && to - from >= em * MIN_COLUMN && typical >= ((to - from) * 0.4).max(em * MIN_COLUMN * 0.8)
    };
    let (a, b) = (bounds(&left), bounds(&right));
    let shared = a.1.min(b.1) - a.0.max(b.0);
    is_prose(&left) && is_prose(&right) && shared >= (a.1 - a.0).min(b.1 - b.0) * 0.5
}

struct Row {
    spans: Vec<Span>,
    y: f64,
    size: f64,
}

fn lines(spans: Vec<Span>) -> String {
    let rows = rows(spans);
    let steps = rows.windows(2).map(|pair| pair[1].y - pair[0].y);
    let usual = median(steps);
    let mut text = String::new();
    let mut last: Option<(f64, f64)> = None;
    for row in rows {
        if let Some((y, size)) = last {
            let step = row.y - y;
            text.push('\n');
            let size = size.min(row.size);
            if step > size * 2.5 || (step > usual * 1.4 && step > size * 1.3) {
                text.push('\n');
            }
        }
        last = Some((row.y, row.size));
        text.push_str(&bidi::logical(joined(row)));
    }
    text
}

fn rows(spans: Vec<Span>) -> Vec<Row> {
    let mut rows: Vec<Row> = vec![];
    for span in spans {
        match rows.last_mut() {
            Some(row) if is_same_line(row, &span) => {
                if span.size > row.size {
                    (row.y, row.size) = (span.y, span.size);
                }
                row.spans.push(span);
            }
            _ => rows.push(Row { y: span.y, size: span.size, spans: vec![span] }),
        }
    }
    rows
}

/// Small raised or lowered text belongs to its line; lines next to a drop cap don't.
fn is_same_line(row: &Row, span: &Span) -> bool {
    let (small, large) = (row.size.min(span.size), row.size.max(span.size));
    let off = (span.y - row.y).abs();
    off < small * 0.4 || (large < small * 2.2 && off < large * 0.42)
}

fn joined(mut row: Row) -> String {
    row.spans.sort_by(|a, b| a.x0.total_cmp(&b.x0));
    let mut line = String::new();
    let mut end = f64::MIN;
    for span in &row.spans {
        let gap = (span.x0 - end) / row.size;
        if !line.is_empty() && gap > TAB_GAP {
            line.push('\t');
        } else if !line.is_empty() && gap > 0.12 {
            line.push(' ');
        }
        line.push_str(&span.text);
        end = end.max(span.x1);
    }
    line
}

fn median(values: impl Iterator<Item = f64>) -> f64 {
    let mut values: Vec<f64> = values.collect();
    let middle = values.len() / 2;
    if values.is_empty() {
        return 0.0;
    }
    *values.select_nth_unstable_by(middle, f64::total_cmp).1
}
