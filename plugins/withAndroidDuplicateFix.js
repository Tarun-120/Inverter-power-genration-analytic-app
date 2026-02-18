const { withProjectBuildGradle, withAppBuildGradle } = require('@expo/config-plugins');

/**
 * Expo plugin to resolve "Duplicate class" and "Duplicate resource" errors 
 * in Android builds by forcing Gradle to exclude legacy support libraries 
 * and pick first for META-INF conflicts.
 */
const withAndroidDuplicateFix = (config) => {
    // 1. Root build.gradle: Resolution Strategy
    config = withProjectBuildGradle(config, (config) => {
        if (config.modResults.language === 'groovy') {
            config.modResults.contents = addResolutionStrategy(config.modResults.contents);
        }
        return config;
    });

    // 2. App build.gradle: Packaging Options
    config = withAppBuildGradle(config, (config) => {
        if (config.modResults.language === 'groovy') {
            config.modResults.contents = addPackagingOptions(config.modResults.contents);
        }
        return config;
    });

    return config;
};

function addResolutionStrategy(content) {
    const fixString = `
allprojects {
    configurations.all {
        resolutionStrategy {
            force 'androidx.core:core:1.16.0'
            force 'androidx.versionedparcelable:versionedparcelable:1.1.1'
            force 'androidx.annotation:annotation:1.9.1'
        }
        exclude group: 'com.android.support', module: 'support-compat'
        exclude group: 'com.android.support', module: 'support-annotations'
        exclude group: 'com.android.support', module: 'support-core-utils'
        exclude group: 'com.android.support', module: 'support-core-ui'
        exclude group: 'com.android.support', module: 'appcompat-v7'
        exclude group: 'com.android.support', module: 'support-v4'
        exclude group: 'com.android.support', module: 'versionedparcelable'
        exclude group: 'com.android.support', module: 'customview'
    }
}
`;
    return content + fixString;
}

function addPackagingOptions(content) {
    const packagingFix = `
    packaging {
        pickFirst 'META-INF/androidx.customview_customview.version'
        pickFirst 'META-INF/androidx.versionedparcelable_versionedparcelable.version'
        pickFirst 'META-INF/androidx.core_core.version'
        pickFirst 'META-INF/androidx.annotation_annotation.version'
        pickFirst 'META-INF/androidx.lifecycle_lifecycle-runtime.version'
        pickFirst 'META-INF/androidx.legacy_legacy-support-core-ui.version'
        pickFirst 'META-INF/androidx.appcompat_appcompat.version'
    }
`;

    // Find the end of the android { ... } block
    if (content.includes('android {')) {
        return content.replace('android {', `android { ${packagingFix}`);
    }
    return content;
}

module.exports = withAndroidDuplicateFix;
