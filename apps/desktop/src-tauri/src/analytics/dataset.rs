use crate::analytics::error::AnalyticsError;
use std::path::Path;

/// Sanitize a file name (e.g., "transactions-2024.csv") into a valid DuckDB table identifier.
pub fn sanitize_table_name(file_name: &str) -> String {
    let stem = Path::new(file_name)
        .file_stem()
        .and_then(|s| s.to_str())
        .unwrap_or("dataset");

    let mut result = String::with_capacity(stem.len());
    let mut prev_underscore = false;

    for ch in stem.chars() {
        if ch.is_ascii_alphanumeric() {
            result.push(ch.to_ascii_lowercase());
            prev_underscore = false;
        } else if !prev_underscore && !result.is_empty() {
            result.push('_');
            prev_underscore = true;
        }
    }

    while result.ends_with('_') {
        result.pop();
    }

    if result.is_empty() {
        return "dataset".to_string();
    }

    if result.chars().next().is_some_and(|c| c.is_ascii_digit()) {
        result.insert_str(0, "t_");
    }

    if result.len() > 60 {
        result.truncate(60);
        while result.ends_with('_') {
            result.pop();
        }
    }

    result
}

/// Validate that a table identifier only contains safe ASCII identifier characters.
pub fn validate_identifier(name: &str) -> Result<(), AnalyticsError> {
    if name.is_empty() || name.len() > 64 {
        return Err(AnalyticsError::InvalidIdentifier(name.to_string()));
    }
    let mut chars = name.chars();
    let Some(first) = chars.next() else {
        return Err(AnalyticsError::InvalidIdentifier(name.to_string()));
    };
    if !(first.is_ascii_alphabetic() || first == '_') {
        return Err(AnalyticsError::InvalidIdentifier(name.to_string()));
    }
    if !chars.all(|c| c.is_ascii_alphanumeric() || c == '_') {
        return Err(AnalyticsError::InvalidIdentifier(name.to_string()));
    }
    Ok(())
}

/// Quote an arbitrary SQL identifier (e.g. a CSV column header) safely using double-quote escaping.
pub fn quote_identifier(name: &str) -> String {
    format!("\"{}\"", name.replace('"', "\"\""))
}

/// Escape a string literal for SQL single-quoted contexts (e.g. file paths in read_csv_auto).
pub fn quote_string_literal(value: &str) -> String {
    format!("'{}'", value.replace('\'', "''"))
}
