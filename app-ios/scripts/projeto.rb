# Ajusta o projeto do Xcode: versão, ícones alternativos, permissões e a extensão SphexWidgets.
require 'xcodeproj'
caminho, versao, numero, icones, sons = ARGV
proj = Xcodeproj::Project.open(caminho)
app = proj.targets.find { |t| t.name == 'App' } or abort('alvo App não encontrado')
abort('extensão já existe') if proj.targets.any? { |t| t.name == 'SphexWidgets' }

comuns = {
  'MARKETING_VERSION' => versao, 'CURRENT_PROJECT_VERSION' => numero, 'IPHONEOS_DEPLOYMENT_TARGET' => '16.2',
  'TARGETED_DEVICE_FAMILY' => '1', 'SWIFT_VERSION' => '5.0', 'DEVELOPMENT_TEAM' => '22V5BQSQMQ', 'CODE_SIGN_STYLE' => 'Automatic'
}
proj.build_configurations.each { |c| c.build_settings['IPHONEOS_DEPLOYMENT_TARGET'] = '16.2' }
app.build_configurations.each do |c|
  c.build_settings.merge!(comuns)
  c.build_settings['PRODUCT_BUNDLE_IDENTIFIER'] = 'br.com.sphexpay.app'
  c.build_settings['CODE_SIGN_ENTITLEMENTS'] = 'App/App.entitlements'
  c.build_settings['ASSETCATALOG_COMPILER_APPICON_NAME'] = 'AppIcon'
  c.build_settings['ASSETCATALOG_COMPILER_ALTERNATE_APPICON_NAMES'] = icones
  c.build_settings['ASSETCATALOG_COMPILER_INCLUDE_ALL_APPICON_ASSETS'] = 'YES'
end
pasta = proj.main_group.children.find { |g| g.respond_to?(:path) && g.path == 'App' } or abort('grupo App não encontrado')
app.add_resources([pasta.new_reference('PrivacyInfo.xcprivacy')])
app.add_resources(sons.split.map { |f| pasta.new_reference(f) })
app.add_file_references([pasta.new_reference('Galeria.swift')])

ext = proj.new_target(:app_extension, 'SphexWidgets', :ios, '16.2', nil, :swift)
grupo = proj.main_group.new_group('SphexWidgets', 'SphexWidgets')
ext.add_file_references([grupo.new_reference('SphexWidgets.swift')])
ext.add_resources([grupo.new_reference('Assets.xcassets')])
grupo.new_reference('Info.plist')
ext.add_system_frameworks(%w[WidgetKit SwiftUI ActivityKit])
ext.build_configurations.each do |c|
  c.build_settings.merge!(comuns)
  c.build_settings.merge!(
    'PRODUCT_BUNDLE_IDENTIFIER' => 'br.com.sphexpay.app.widgets', 'PRODUCT_NAME' => '$(TARGET_NAME)',
    'INFOPLIST_FILE' => 'SphexWidgets/Info.plist', 'GENERATE_INFOPLIST_FILE' => 'NO',
    'CODE_SIGN_ENTITLEMENTS' => 'SphexWidgets/SphexWidgets.entitlements', 'SKIP_INSTALL' => 'YES',
    'APPLICATION_EXTENSION_API_ONLY' => 'YES', 'ASSETCATALOG_COMPILER_APPICON_NAME' => '',
    'LD_RUNPATH_SEARCH_PATHS' => '$(inherited) @executable_path/Frameworks @executable_path/../../Frameworks'
  )
end
app.add_dependency(ext)
fase = app.new_copy_files_build_phase('Embed Foundation Extensions')
fase.symbol_dst_subfolder_spec = :plug_ins
fase.add_file_reference(ext.product_reference).settings = { 'ATTRIBUTES' => ['RemoveHeadersOnCopy'] }
proj.save
puts "Versão #{versao} (#{numero}), widgets e ícones prontos"
