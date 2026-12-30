//! Opens PDFs for reading (hayro): rendering and text.

use hayro::hayro_syntax::{DecryptionError, LoadPdfError, Pdf};
use rayon::{ThreadPool, ThreadPoolBuilder};

use crate::error::{Error, Result};
use crate::job::Input;

pub fn open(input: &Input) -> Result<Pdf> {
    let bytes = std::fs::read(&input.path)?;
    let password = input.password.as_deref().unwrap_or_default();
    let pdf = Pdf::new_with_password(bytes, password).map_err(|error| match error {
        LoadPdfError::Decryption(DecryptionError::PasswordProtected) if password.is_empty() => {
            Error::password_needed(&input.name)
        }
        LoadPdfError::Decryption(DecryptionError::PasswordProtected) => Error::wrong_password(&input.name),
        LoadPdfError::Decryption(DecryptionError::UnsupportedAlgorithm) => {
            Error::invalid(format!("{} is locked in a way this tool can't open", input.name))
        }
        _ => Error::damaged(),
    })?;
    if pdf.pages().is_empty() { Err(Error::damaged()) } else { Ok(pdf) }
}

/// At most 8 threads: each one reserves address space, which `limits` caps. Deep nesting in a PDF needs the stack.
pub fn pool(max: usize) -> Result<ThreadPool> {
    let cores = std::thread::available_parallelism().map_or(2, usize::from);
    ThreadPoolBuilder::new()
        .num_threads(max.min(cores).clamp(1, 8))
        .stack_size(16 * 1024 * 1024)
        .build()
        .map_err(|error| Error::new("internal", error.to_string()))
}
