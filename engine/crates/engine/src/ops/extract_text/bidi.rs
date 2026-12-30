//! PDFs place Hebrew and Arabic by position, so a line read left to right is backwards.

pub fn is_rtl(char: char) -> bool {
    matches!(char, '\u{590}'..='\u{8ff}' | '\u{fb1d}'..='\u{fdff}' | '\u{fe70}'..='\u{fefc}')
}

/// A line in the order seen → the order read.
pub fn logical(line: String) -> String {
    let rtl = line.chars().filter(|&char| is_rtl(char)).count();
    if rtl == 0 {
        return line;
    }
    let ltr = line.chars().filter(|&char| char.is_alphabetic() && !is_rtl(char)).count();
    if ltr > rtl {
        return turn_runs(line.chars().collect(), is_rtl);
    }
    let turned = line.chars().rev().map(mirrored).collect();
    turn_runs(turned, |char| char.is_alphanumeric() && !is_rtl(char))
}

/// Reverses each stretch that starts and ends with a matching character, spaces and signs between them included.
fn turn_runs(mut chars: Vec<char>, matches: impl Fn(char) -> bool) -> String {
    let mut from = 0;
    while let Some(start) = (from..chars.len()).find(|&index| matches(chars[index])) {
        let ends = |index: &usize| chars[*index].is_alphabetic() && !matches(chars[*index]);
        let stop = (start..chars.len()).find(ends).unwrap_or(chars.len());
        let end = (start..stop).rev().find(|&index| matches(chars[index])).unwrap_or(start) + 1;
        chars[start..end].reverse();
        chars[start..end].iter_mut().for_each(|char| *char = mirrored(*char));
        from = end;
    }
    chars.into_iter().collect()
}

fn mirrored(char: char) -> char {
    match char {
        '(' => ')',
        ')' => '(',
        '[' => ']',
        ']' => '[',
        '{' => '}',
        '}' => '{',
        '<' => '>',
        '>' => '<',
        char => char,
    }
}

#[cfg(test)]
mod tests {
    use super::logical;

    #[test]
    fn turns_right_to_left_lines_around() {
        assert_eq!(logical("plain (text)".into()), "plain (text)");
        assert_eq!(logical("םלוע םולש".into()), "שלום עולם");
        assert_eq!(logical("2024 תנש (ןושאר)".into()), "(ראשון) שנת 2024");
        assert_eq!(logical("The word םולש means peace".into()), "The word שלום means peace");
    }
}
