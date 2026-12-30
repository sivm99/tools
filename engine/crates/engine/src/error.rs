pub type Result<T, E = Error> = std::result::Result<T, E>;

/// `code` is for the API and the web app, `message` is shown to people as it is.
#[derive(Debug)]
pub struct Error {
    pub code: &'static str,
    pub message: String,
}

impl Error {
    pub fn new(code: &'static str, message: impl Into<String>) -> Self {
        Self { code, message: message.into() }
    }
    pub fn invalid(message: impl Into<String>) -> Self {
        Self::new("invalid", message)
    }
    pub fn damaged() -> Self {
        Self::new("damaged", "This file is damaged or isn't what its name says")
    }
    pub fn password_needed(name: &str) -> Self {
        Self::new("password_needed", format!("{name} is locked. Enter its password."))
    }
    pub fn wrong_password(name: &str) -> Self {
        Self::new("wrong_password", format!("That password doesn't open {name}"))
    }
}

impl From<std::io::Error> for Error {
    fn from(error: std::io::Error) -> Self {
        Self::new("internal", error.to_string())
    }
}

impl From<serde_json::Error> for Error {
    fn from(error: serde_json::Error) -> Self {
        Self::new("internal", error.to_string())
    }
}

impl From<lopdf::Error> for Error {
    fn from(_: lopdf::Error) -> Self {
        Self::damaged()
    }
}
