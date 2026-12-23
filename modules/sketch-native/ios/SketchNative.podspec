Pod::Spec.new do |s|
  s.name           = 'SketchNative'
  s.version        = '1.0.0'
  s.summary        = 'HWP to PDF and PDF to image conversion for SketchPDF'
  s.description    = s.summary
  s.license        = 'MIT'
  s.author         = 'SketchPDF'
  s.homepage       = 'https://github.com/BraveKoon/SketchPDF'
  s.platforms      = { :ios => '16.4' }
  s.swift_version  = '5.9'
  s.source         = { git: '' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES' }
  s.source_files   = '*.swift'
  # Written by scripts/build-hwp-converter.mjs (npm postinstall).
  s.resource_bundles = { 'SketchNativeResources' => ['Resources/*'] }
end
