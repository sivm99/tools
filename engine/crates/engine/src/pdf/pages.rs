use crate::error::{Error, Result};

/// `1-3,5,8-` → 0-based pages in the order written. Empty means every page.
pub fn select(spec: &str, total: usize) -> Result<Vec<usize>> {
    let parts = parts(spec, total)?;
    if parts.is_empty() {
        return Ok((0..total).collect());
    }
    let mut seen = vec![false; total];
    Ok(parts.into_iter().flatten().filter(|&page| !std::mem::replace(&mut seen[page], true)).collect())
}

/// The same syntax, one list per comma part. `5-3` counts down.
pub fn parts(spec: &str, total: usize) -> Result<Vec<Vec<usize>>> {
    spec.split(',').map(str::trim).filter(|part| !part.is_empty()).map(|part| range(part, total)).collect()
}

fn range(part: &str, total: usize) -> Result<Vec<usize>> {
    let Some((from, to)) = part.split_once('-') else {
        return Ok(vec![number(part, total)?]);
    };
    if from.trim().is_empty() && to.trim().is_empty() {
        return Err(unreadable(part));
    }
    let from = if from.trim().is_empty() { 0 } else { number(from, total)? };
    let to = if to.trim().is_empty() { total.saturating_sub(1) } else { number(to, total)? };
    Ok(if from <= to { (from..=to).collect() } else { (to..=from).rev().collect() })
}

fn number(text: &str, total: usize) -> Result<usize> {
    let text = text.trim();
    if text.is_empty() || !text.bytes().all(|byte| byte.is_ascii_digit()) {
        return Err(unreadable(text));
    }
    match text.parse::<usize>() {
        Ok(page) if (1..=total).contains(&page) => Ok(page - 1),
        _ => Err(out_of_range(text, total)),
    }
}

fn unreadable(text: &str) -> Error {
    Error::invalid(format!("\"{text}\" isn't a page number. Use numbers like 1-3, 5"))
}

/// Says how many pages there are.
pub fn out_of_range(page: &str, total: usize) -> Error {
    let has = if total == 1 { "1 page".into() } else { format!("{total} pages") };
    Error::invalid(format!("There is no page {page}, this PDF has {has}"))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reads_lists_ranges_and_open_ends() {
        assert_eq!(select("1-3, 5,8-", 9).unwrap(), [0, 1, 2, 4, 7, 8]);
        assert_eq!(select("", 3).unwrap(), [0, 1, 2]);
        assert_eq!(select("-2,2,1", 3).unwrap(), [0, 1]);
        assert_eq!(parts("1-2,2", 3).unwrap(), vec![vec![0, 1], vec![1]]);
        assert_eq!(parts("3-1", 3).unwrap(), vec![vec![2, 1, 0]]);
    }

    #[test]
    fn explains_what_is_wrong() {
        assert_eq!(select("7", 4).unwrap_err().message, "There is no page 7, this PDF has 4 pages");
        for bad in ["0", "2-9", "99999999999999999999999", "1-2-3", "-", "1 2"] {
            assert_eq!(select(bad, 4).unwrap_err().code, "invalid", "{bad}");
        }
    }
}
