Pod::Spec.new do |s|
  s.name           = 'AudioDevices'
  s.version        = '1.0.0'
  s.summary        = 'Tells whether a headset or earbuds are connected'
  s.license        = 'UNLICENSED'
  s.author         = 'Flight Checklist'
  s.homepage       = 'https://github.com/Zachwitte21/flight-checklist'
  s.platforms      = { :ios => '16.4' }
  s.swift_version  = '5.9'
  s.source         = { :path => '.' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'

  s.source_files = '**/*.swift'
  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
    'SWIFT_COMPILATION_MODE' => 'wholemodule'
  }
end
