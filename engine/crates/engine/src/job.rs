use std::path::{Path, PathBuf};

use serde::{Deserialize, Serialize, de::DeserializeOwned};
use serde_json::Value;

use crate::error::{Error, Result};

#[derive(Deserialize)]
pub struct Input {
    pub path: PathBuf,
    /// Original file name, for messages and output names. Never used as a path.
    pub name: String,
    pub password: Option<String>,
}

impl Input {
    /// `report.pdf` → `report`
    pub fn stem(&self) -> &str {
        self.name.rsplit_once('.').map_or(self.name.as_str(), |(stem, _)| stem)
    }
}

#[derive(Deserialize, Default)]
#[serde(rename_all = "camelCase", default)]
pub struct Secrets {
    pub new_password: String,
    pub owner_password: String,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Job {
    pub op: String,
    pub inputs: Vec<Input>,
    pub out_dir: PathBuf,
    #[serde(default)]
    pub options: Value,
    #[serde(default)]
    pub secrets: Secrets,
}

impl Job {
    /// Options are already checked and filled with defaults by the API.
    pub fn options<T: DeserializeOwned>(&self) -> Result<T> {
        Ok(serde_json::from_value(self.options.clone())?)
    }
    pub fn input(&self) -> Result<&Input> {
        self.inputs.first().ok_or_else(|| Error::invalid("Add a file first"))
    }
}

#[derive(Serialize)]
pub struct OutFile {
    pub path: PathBuf,
    pub name: String,
}

/// `meta` is small JSON facts the page shows next to the result, such as `{"pages": 12}`.
pub struct Reply {
    pub files: Vec<OutFile>,
    pub meta: Value,
}

impl Reply {
    /// Writes `bytes` into the job folder and returns it as the only file.
    pub fn file(out_dir: &Path, name: impl Into<String>, bytes: &[u8], meta: Value) -> Result<Self> {
        let path = out_dir.join("out");
        std::fs::write(&path, bytes)?;
        Ok(Self { files: vec![OutFile { path, name: name.into() }], meta })
    }
    /// No file, only facts.
    pub fn facts(meta: Value) -> Self {
        Self { files: vec![], meta }
    }
}
