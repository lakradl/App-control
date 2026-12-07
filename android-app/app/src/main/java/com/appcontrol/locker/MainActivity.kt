package com.appcontrol.locker

import android.app.ActivityManager
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Bundle
import android.text.Editable
import android.text.InputFilter
import android.text.InputType
import android.text.TextWatcher
import android.view.Gravity
import android.view.View
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import android.widget.Toast
import androidx.appcompat.app.AlertDialog
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import com.google.android.material.button.MaterialButton
import com.google.android.material.switchmaterial.SwitchMaterial
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

data class InstalledAppItem(
    val packageName: String,
    val appName: String,
    val initials: String,
    val accentHex: String
)

class MainActivity : AppCompatActivity() {

    private lateinit var store: RuleStore
    private lateinit var contentContainer: LinearLayout
    private lateinit var navButtons: Map<String, TextView>

    private var activeTab: String = TAB_APPS
    private var searchQuery: String = ""
    private var installedApps: List<InstalledAppItem> = emptyList()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        store = RuleStore(this)
        installedApps = loadInstalledApps()

        setContentView(buildShellLayout())
        ensureBackgroundService()
        renderActiveTab()

        if (store.getPin() == null) {
            showPinSetupDialog(isChange = false)
        }
    }

    override fun onResume() {
        super.onResume()
        installedApps = loadInstalledApps()
        renderActiveTab()
    }

    private fun dp(value: Int): Int = (value * resources.displayMetrics.density).toInt()

    private fun roundedBg(colorHex: String, radiusDp: Int, strokeHex: String? = null): GradientDrawable {
        return GradientDrawable().apply {
            setColor(Color.parseColor(colorHex))
            cornerRadius = dp(radiusDp).toFloat()
            if (strokeHex != null) {
                setStroke(dp(1), Color.parseColor(strokeHex))
            }
        }
    }

    private fun buildShellLayout(): LinearLayout {
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(Color.parseColor("#0E1117"))
        }

        val scroll = ScrollView(this).apply {
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                0,
                1f
            )
            isFillViewport = true
        }

        contentContainer = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(16), dp(16), dp(16), dp(24))
        }
        scroll.addView(contentContainer)
        root.addView(scroll)

        // Bottom Navigation Bar: Apps / Background / Activity / Settings
        val bottomBar = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            setBackgroundColor(Color.parseColor("#121620"))
            setPadding(dp(8), dp(10), dp(8), dp(12))
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            )
        }

        val tabs = listOf(
            TAB_APPS to "Apps",
            TAB_BACKGROUND to "Background",
            TAB_ACTIVITY to "Activity",
            TAB_SETTINGS to "Settings"
        )

        val buttonMap = mutableMapOf<String, TextView>()
        for ((tabId, label) in tabs) {
            val btn = TextView(this).apply {
                text = label
                textSize = 12f
                gravity = Gravity.CENTER
                setPadding(dp(4), dp(10), dp(4), dp(10))
                layoutParams = LinearLayout.LayoutParams(
                    0,
                    LinearLayout.LayoutParams.WRAP_CONTENT,
                    1f
                )
                setOnClickListener {
                    activeTab = tabId
                    updateNavColors()
                    renderActiveTab()
                }
            }
            buttonMap[tabId] = btn
            bottomBar.addView(btn)
        }
        navButtons = buttonMap
        updateNavColors()
        root.addView(bottomBar)

        return root
    }

    private fun updateNavColors() {
        for ((tabId, view) in navButtons) {
            val active = tabId == activeTab
            view.setTextColor(Color.parseColor(if (active) "#7C83FF" else "#8C95AA"))
            view.setTypeface(null, if (active) Typeface.BOLD else Typeface.NORMAL)
        }
    }

    private fun renderActiveTab() {
        contentContainer.removeAllViews()
        when (activeTab) {
            TAB_APPS -> renderAppsTab()
            TAB_BACKGROUND -> renderBackgroundTab()
            TAB_ACTIVITY -> renderActivityTab()
            TAB_SETTINGS -> renderSettingsTab()
        }
    }

    private fun renderAppsTab() {
        addHeader("App Control", if (store.isMasterEnabled()) "Protection active" else "Protection paused")

        // Dashboard card
        val dashCard = makeCard()
        val switchRow = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
        }
        val titleCol = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f)
        }
        titleCol.addView(makeLabel("Master Protection", 15f, "#FFFFFF", true))
        titleCol.addView(
            makeLabel(
                if (store.isMasterEnabled()) "Blocked and Always Ask apps trigger the lock screen."
                else "All apps open freely while protection is off.",
                12f,
                "#9BA3B8",
                false
            )
        )

        val masterSwitch = SwitchMaterial(this).apply {
            isChecked = store.isMasterEnabled()
            setOnClickListener {
                val desired = isChecked
                if (desired) {
                    store.setMasterEnabled(true)
                    ensureBackgroundService()
                    renderActiveTab()
                } else {
                    isChecked = true
                    verifyPin("Pause Protection", "Enter your 4-digit PIN to turn off Master Protection.") {
                        store.setMasterEnabled(false)
                        renderActiveTab()
                    }
                }
            }
        }
        switchRow.addView(titleCol)
        switchRow.addView(masterSwitch)
        dashCard.addView(switchRow)

        // Stats row: Total / Always Allow / Blocked / Always Ask
        var allowedCount = 0
        var blockedCount = 0
        var askCount = 0
        for (app in installedApps) {
            when (store.getRule(app.packageName)) {
                AppRule.ALWAYS_ALLOW -> allowedCount++
                AppRule.BLOCKED -> blockedCount++
                AppRule.ALWAYS_ASK -> askCount++
            }
        }

        val statsRow = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            setPadding(0, dp(14), 0, 0)
        }
        statsRow.addView(makeStatCell(installedApps.size.toString(), "Total", "#FFFFFF"))
        statsRow.addView(makeStatCell(allowedCount.toString(), "Always Allow", "#34D399"))
        statsRow.addView(makeStatCell(blockedCount.toString(), "Blocked", "#F87171"))
        statsRow.addView(makeStatCell(askCount.toString(), "Always Ask", "#FBBF24"))
        dashCard.addView(statsRow)
        contentContainer.addView(dashCard)

        // Red permissions warning banner when any permission is off
        val permissions = PermissionHelper.getAllPermissions(this)
        val missingCount = permissions.count { !it.granted }
        if (missingCount > 0) {
            val banner = LinearLayout(this).apply {
                orientation = LinearLayout.VERTICAL
                background = roundedBg("#2A141A", 16, "#F87171")
                setPadding(dp(14), dp(14), dp(14), dp(14))
                layoutParams = LinearLayout.LayoutParams(
                    LinearLayout.LayoutParams.MATCH_PARENT,
                    LinearLayout.LayoutParams.WRAP_CONTENT
                ).apply { topMargin = dp(12) }
            }
            banner.addView(makeLabel("Permissions needed ($missingCount off)", 14f, "#FECACA", true))
            banner.addView(
                makeLabel(
                    "Grant Android Usage Access, Overlay, Accessibility, Notifications, and Battery permissions.",
                    12f,
                    "#FCA5A5",
                    false
                )
            )
            val reviewBtn = MaterialButton(this).apply {
                text = "Review Permissions"
                isAllCaps = false
                textSize = 12f
                setTextColor(Color.WHITE)
                setBackgroundColor(Color.parseColor("#EF4444"))
                cornerRadius = dp(12)
                layoutParams = LinearLayout.LayoutParams(
                    LinearLayout.LayoutParams.WRAP_CONTENT,
                    dp(40)
                ).apply { topMargin = dp(10) }
                setOnClickListener {
                    activeTab = TAB_SETTINGS
                    updateNavColors()
                    renderActiveTab()
                }
            }
            banner.addView(reviewBtn)
            contentContainer.addView(banner)
        }

        // Search box
        val searchBox = EditText(this).apply {
            hint = "Search installed apps..."
            setHintTextColor(Color.parseColor("#7B8499"))
            setTextColor(Color.WHITE)
            textSize = 14f
            setText(searchQuery)
            setSelection(searchQuery.length)
            background = roundedBg("#171B26", 12, "#2A3142")
            setPadding(dp(14), dp(12), dp(14), dp(12))
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            ).apply {
                topMargin = dp(14)
                bottomMargin = dp(10)
            }
        }
        val listHost = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
        }
        searchBox.addTextChangedListener(object : TextWatcher {
            override fun beforeTextChanged(s: CharSequence?, start: Int, count: Int, after: Int) {}
            override fun onTextChanged(s: CharSequence?, start: Int, before: Int, count: Int) {
                searchQuery = s?.toString() ?: ""
                populateAppRows(listHost)
            }
            override fun afterTextChanged(s: Editable?) {}
        })
        contentContainer.addView(searchBox)
        contentContainer.addView(listHost)
        populateAppRows(listHost)
    }

    private fun populateAppRows(host: LinearLayout) {
        host.removeAllViews()
        val q = searchQuery.trim().lowercase(Locale.getDefault())
        val filtered = installedApps.filter {
            q.isEmpty() || it.appName.lowercase(Locale.getDefault()).contains(q)
        }

        if (filtered.isEmpty()) {
            host.addView(makeLabel("No matching apps found.", 13f, "#8C95AA", false))
            return
        }

        for (app in filtered) {
            val currentRule = store.getRule(app.packageName)
            val card = makeCard(topMarginDp = 8)

            val topRow = LinearLayout(this).apply {
                orientation = LinearLayout.HORIZONTAL
                gravity = Gravity.CENTER_VERTICAL
            }

            val icon = TextView(this).apply {
                text = app.initials
                textSize = 14f
                setTypeface(null, Typeface.BOLD)
                setTextColor(Color.WHITE)
                gravity = Gravity.CENTER
                background = roundedBg(app.accentHex, 12)
                layoutParams = LinearLayout.LayoutParams(dp(40), dp(40)).apply {
                    rightMargin = dp(12)
                }
            }
            topRow.addView(icon)

            val infoCol = LinearLayout(this).apply {
                orientation = LinearLayout.VERTICAL
                layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f)
            }
            infoCol.addView(makeLabel(app.appName, 15f, "#FFFFFF", true))
            if (currentRule == AppRule.BLOCKED) {
                infoCol.addView(
                    makeLabel(
                        "Blocked in foreground · Blocked in background",
                        11f,
                        "#FCA5A5",
                        false
                    )
                )
            } else {
                infoCol.addView(makeLabel(app.packageName, 11f, "#7F889E", false))
            }
            topRow.addView(infoCol)
            card.addView(topRow)

            // Rule picker: Always Allow / Always Ask / Blocked
            val ruleRow = LinearLayout(this).apply {
                orientation = LinearLayout.HORIZONTAL
                background = roundedBg("#0E1117", 12)
                setPadding(dp(4), dp(4), dp(4), dp(4))
                layoutParams = LinearLayout.LayoutParams(
                    LinearLayout.LayoutParams.MATCH_PARENT,
                    LinearLayout.LayoutParams.WRAP_CONTENT
                ).apply { topMargin = dp(10) }
            }

            for (ruleOption in listOf(AppRule.ALWAYS_ALLOW, AppRule.ALWAYS_ASK, AppRule.BLOCKED)) {
                val selected = currentRule == ruleOption
                val pillBg = when {
                    !selected -> "#0E1117"
                    ruleOption == AppRule.ALWAYS_ALLOW -> "#14332A"
                    ruleOption == AppRule.ALWAYS_ASK -> "#332812"
                    else -> "#36181E"
                }
                val textColor = when {
                    !selected -> "#7F889E"
                    ruleOption == AppRule.ALWAYS_ALLOW -> "#6EE7B7"
                    ruleOption == AppRule.ALWAYS_ASK -> "#FCD34D"
                    else -> "#FCA5A5"
                }

                val btn = TextView(this).apply {
                    text = ruleOption.label
                    textSize = 11f
                    gravity = Gravity.CENTER
                    setTextColor(Color.parseColor(textColor))
                    setTypeface(null, if (selected) Typeface.BOLD else Typeface.NORMAL)
                    background = roundedBg(pillBg, 8)
                    setPadding(dp(4), dp(8), dp(4), dp(8))
                    layoutParams = LinearLayout.LayoutParams(
                        0,
                        LinearLayout.LayoutParams.WRAP_CONTENT,
                        1f
                    )
                    setOnClickListener {
                        if (!selected) {
                            verifyPin(
                                "Enter PIN to Change Rule",
                                "Set ${app.appName} to ${ruleOption.label}."
                            ) {
                                store.setRule(app.packageName, app.appName, ruleOption)
                                if (ruleOption == AppRule.BLOCKED) {
                                    stopPackageInBackground(app.packageName)
                                }
                                renderActiveTab()
                            }
                        }
                    }
                }
                ruleRow.addView(btn)
            }
            card.addView(ruleRow)
            host.addView(card)
        }
    }

    private fun renderBackgroundTab() {
        addHeader("Background", "Stops blocked and denied apps from running in the background")

        val monitorCard = makeCard()
        val row = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
        }
        val infoCol = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f)
        }
        infoCol.addView(makeLabel("Background Monitor", 15f, "#FFFFFF", true))
        infoCol.addView(
            makeLabel(
                if (store.isMasterEnabled() && store.isBackgroundMonitorEnabled())
                    "Continuously stopping blocked and denied apps."
                else "Monitor paused.",
                12f,
                "#9BA3B8",
                false
            )
        )
        val bgSwitch = SwitchMaterial(this).apply {
            isChecked = store.isBackgroundMonitorEnabled()
            setOnCheckedChangeListener { _, checked ->
                store.setBackgroundMonitorEnabled(checked)
                if (checked) ensureBackgroundService()
                renderActiveTab()
            }
        }
        row.addView(infoCol)
        row.addView(bgSwitch)
        monitorCard.addView(row)

        val sweepBtn = MaterialButton(this).apply {
            text = "Stop Blocked Apps Now"
            isAllCaps = false
            textSize = 13f
            setTextColor(Color.WHITE)
            setBackgroundColor(Color.parseColor("#7C83FF"))
            cornerRadius = dp(12)
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                dp(44)
            ).apply { topMargin = dp(12) }
            setOnClickListener {
                var stopped = 0
                for (app in installedApps) {
                    if (store.isBackgroundRestricted(app.packageName)) {
                        stopPackageInBackground(app.packageName)
                        store.recordBackgroundBlock(app.packageName, app.appName)
                        stopped++
                    }
                }
                Toast.makeText(
                    this@MainActivity,
                    if (stopped > 0) "Stopped $stopped blocked app(s) in background"
                    else "No blocked or denied apps to stop",
                    Toast.LENGTH_SHORT
                ).show()
                renderActiveTab()
            }
        }
        monitorCard.addView(sweepBtn)
        contentContainer.addView(monitorCard)

        val sorted = installedApps.sortedWith(
            compareBy<InstalledAppItem> { if (store.isBackgroundRestricted(it.packageName)) 0 else 1 }
                .thenBy { it.appName.lowercase(Locale.getDefault()) }
        )

        for (app in sorted) {
            val restricted = store.isBackgroundRestricted(app.packageName)
            val rule = store.getRule(app.packageName)
            val statusText = when {
                restricted -> "Not running in background"
                rule == AppRule.ALWAYS_ALLOW -> "Allowed in background"
                store.isTemporarilyAllowed(app.packageName) -> "Allowed in background (15-min pass)"
                else -> "Paused until allowed"
            }
            val statusColor = when {
                restricted -> "#FCA5A5"
                rule == AppRule.ALWAYS_ALLOW -> "#6EE7B7"
                else -> "#FCD34D"
            }

            val card = makeCard(topMarginDp = 8)
            card.addView(makeLabel(app.appName, 15f, "#FFFFFF", true))
            card.addView(makeLabel(statusText, 12f, statusColor, false))

            if (restricted) {
                val count = store.getBackgroundBlocksCount(app.packageName)
                if (count > 0) {
                    card.addView(makeLabel("$count background attempt(s) stopped", 11f, "#8C95AA", false))
                }
                val stopBtn = MaterialButton(this).apply {
                    text = "Stop background now"
                    isAllCaps = false
                    textSize = 12f
                    setTextColor(Color.parseColor("#FCA5A5"))
                    setBackgroundColor(Color.parseColor("#2A141A"))
                    cornerRadius = dp(10)
                    layoutParams = LinearLayout.LayoutParams(
                        LinearLayout.LayoutParams.MATCH_PARENT,
                        dp(40)
                    ).apply { topMargin = dp(8) }
                    setOnClickListener {
                        stopPackageInBackground(app.packageName)
                        store.recordBackgroundBlock(app.packageName, app.appName)
                        Toast.makeText(
                            this@MainActivity,
                            "Blocked in background — ${app.appName}",
                            Toast.LENGTH_SHORT
                        ).show()
                        renderActiveTab()
                    }
                }
                card.addView(stopBtn)
            }
            contentContainer.addView(card)
        }
    }

    private fun renderActivityTab() {
        val headerRow = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            ).apply { bottomMargin = dp(12) }
        }
        val titleCol = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f)
        }
        titleCol.addView(makeLabel("Recent Activity", 20f, "#FFFFFF", true))
        titleCol.addView(makeLabel("Last 10 lock, rule, and background events", 12f, "#8C95AA", false))

        val clearBtn = MaterialButton(this).apply {
            text = "Clear"
            isAllCaps = false
            textSize = 12f
            setTextColor(Color.WHITE)
            setBackgroundColor(Color.parseColor("#1E2433"))
            cornerRadius = dp(10)
            setOnClickListener {
                store.clearActivity()
                renderActiveTab()
            }
        }
        headerRow.addView(titleCol)
        headerRow.addView(clearBtn)
        contentContainer.addView(headerRow)

        val entries = store.getActivityLog()
        if (entries.isEmpty()) {
            val emptyCard = makeCard()
            emptyCard.addView(makeLabel("No recent activity yet.", 14f, "#8C95AA", false))
            contentContainer.addView(emptyCard)
            return
        }

        val timeFormat = SimpleDateFormat("HH:mm:ss", Locale.getDefault())
        for (entry in entries) {
            val card = makeCard(topMarginDp = 8)
            card.addView(makeLabel(entry.message, 14f, "#F1F4FA", false))
            card.addView(makeLabel(timeFormat.format(Date(entry.timestamp)), 11f, "#7F889E", false))
            contentContainer.addView(card)
        }
    }

    private fun renderSettingsTab() {
        addHeader("Settings", "Permissions and PIN security")

        contentContainer.addView(
            makeLabel("Permissions Checklist", 14f, "#FFFFFF", true).apply {
                setPadding(0, dp(4), 0, dp(8))
            }
        )

        for (perm in PermissionHelper.getAllPermissions(this)) {
            val card = makeCard(topMarginDp = 8)
            val row = LinearLayout(this).apply {
                orientation = LinearLayout.HORIZONTAL
                gravity = Gravity.CENTER_VERTICAL
            }
            val col = LinearLayout(this).apply {
                orientation = LinearLayout.VERTICAL
                layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f)
            }
            col.addView(makeLabel(perm.title, 14f, "#FFFFFF", true))
            col.addView(makeLabel(perm.description, 12f, "#8C95AA", false))
            row.addView(col)

            if (perm.granted) {
                row.addView(makeLabel("Granted", 12f, "#34D399", true))
            } else {
                val grantBtn = MaterialButton(this).apply {
                    text = "Grant"
                    isAllCaps = false
                    textSize = 12f
                    setTextColor(Color.WHITE)
                    setBackgroundColor(Color.parseColor("#7C83FF"))
                    cornerRadius = dp(10)
                    setOnClickListener { perm.openSettings() }
                }
                row.addView(grantBtn)
            }
            card.addView(row)
            contentContainer.addView(card)
        }

        contentContainer.addView(
            makeLabel("Security", 14f, "#FFFFFF", true).apply {
                setPadding(0, dp(18), 0, dp(8))
            }
        )

        val pinCard = makeCard()
        val changePinBtn = MaterialButton(this).apply {
            text = "Change 4-Digit PIN"
            isAllCaps = false
            textSize = 14f
            setTextColor(Color.WHITE)
            setBackgroundColor(Color.parseColor("#7C83FF"))
            cornerRadius = dp(12)
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                dp(46)
            )
            setOnClickListener {
                verifyPin("Enter Current PIN", "Verify your current 4-digit PIN first.") {
                    showPinSetupDialog(isChange = true)
                }
            }
        }
        pinCard.addView(changePinBtn)
        contentContainer.addView(pinCard)
    }

    private fun addHeader(title: String, subtitle: String) {
        contentContainer.addView(makeLabel(title, 20f, "#FFFFFF", true))
        contentContainer.addView(
            makeLabel(subtitle, 12f, "#8C95AA", false).apply {
                setPadding(0, dp(2), 0, dp(14))
            }
        )
    }

    private fun makeCard(topMarginDp: Int = 0): LinearLayout {
        return LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            background = roundedBg("#171B26", 16, "#23293A")
            setPadding(dp(14), dp(14), dp(14), dp(14))
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            ).apply {
                topMargin = dp(topMarginDp)
            }
        }
    }

    private fun makeLabel(text: String, sizeSp: Float, colorHex: String, bold: Boolean): TextView {
        return TextView(this).apply {
            this.text = text
            textSize = sizeSp
            setTextColor(Color.parseColor(colorHex))
            if (bold) setTypeface(null, Typeface.BOLD)
        }
    }

    private fun makeStatCell(value: String, label: String, colorHex: String): LinearLayout {
        return LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f)
            addView(makeLabel(value, 18f, colorHex, true).apply { gravity = Gravity.CENTER })
            addView(makeLabel(label, 10f, "#8C95AA", false).apply { gravity = Gravity.CENTER })
        }
    }

    private fun showPinSetupDialog(isChange: Boolean) {
        val layout = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(20), dp(12), dp(20), 0)
        }
        val firstInput = EditText(this).apply {
            hint = "New 4-digit PIN"
            inputType = InputType.TYPE_CLASS_NUMBER or InputType.TYPE_NUMBER_VARIATION_PASSWORD
            filters = arrayOf(InputFilter.LengthFilter(4))
        }
        val confirmInput = EditText(this).apply {
            hint = "Confirm 4-digit PIN"
            inputType = InputType.TYPE_CLASS_NUMBER or InputType.TYPE_NUMBER_VARIATION_PASSWORD
            filters = arrayOf(InputFilter.LengthFilter(4))
        }
        layout.addView(firstInput)
        layout.addView(confirmInput)

        val builder = AlertDialog.Builder(this)
            .setTitle(if (isChange) "Change Security PIN" else "Set Up 4-Digit PIN")
            .setMessage("Your PIN is required whenever changing app rules.")
            .setView(layout)
            .setCancelable(isChange)
            .setPositiveButton("Save", null)

        if (isChange) {
            builder.setNegativeButton("Cancel", null)
        }

        val dialog = builder.create()
        dialog.show()
        dialog.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener {
            val pin1 = firstInput.text.toString()
            val pin2 = confirmInput.text.toString()
            when {
                pin1.length != 4 -> Toast.makeText(this, "Enter exactly 4 digits", Toast.LENGTH_SHORT).show()
                pin1 != pin2 -> Toast.makeText(this, "PINs do not match", Toast.LENGTH_SHORT).show()
                else -> {
                    store.setPin(pin1, isChange)
                    Toast.makeText(this, "PIN saved", Toast.LENGTH_SHORT).show()
                    dialog.dismiss()
                }
            }
        }
    }

    private fun verifyPin(title: String, message: String, onApproved: () -> Unit) {
        val savedPin = store.getPin()
        if (savedPin == null) {
            onApproved()
            return
        }
        val input = EditText(this).apply {
            hint = "Enter 4-digit PIN"
            inputType = InputType.TYPE_CLASS_NUMBER or InputType.TYPE_NUMBER_VARIATION_PASSWORD
            filters = arrayOf(InputFilter.LengthFilter(4))
        }
        AlertDialog.Builder(this)
            .setTitle(title)
            .setMessage(message)
            .setView(input)
            .setPositiveButton("Verify") { _, _ ->
                if (input.text.toString() == savedPin) {
                    onApproved()
                } else {
                    Toast.makeText(this, "Incorrect PIN", Toast.LENGTH_SHORT).show()
                }
            }
            .setNegativeButton("Cancel", null)
            .show()
    }

    private fun stopPackageInBackground(pkg: String) {
        val am = getSystemService(Context.ACTIVITY_SERVICE) as? ActivityManager
        am?.killBackgroundProcesses(pkg)
    }

    private fun ensureBackgroundService() {
        if (!store.isMasterEnabled() || !store.isBackgroundMonitorEnabled()) return
        try {
            val serviceIntent = Intent(this, BackgroundGuardService::class.java)
            ContextCompat.startForegroundService(this, serviceIntent)
        } catch (_: Exception) {
            // Foreground service starts once notification permission is granted
        }
    }

    private fun loadInstalledApps(): List<InstalledAppItem> {
        val palette = listOf(
            "#22C55E", "#E1306C", "#EF4444", "#3B82F6",
            "#F59E0B", "#0EA5E9", "#6366F1", "#10B981", "#EA580C"
        )
        val launcherIntent = Intent(Intent.ACTION_MAIN, null).apply {
            addCategory(Intent.CATEGORY_LAUNCHER)
        }
        val activities = packageManager.queryIntentActivities(launcherIntent, 0)
        val seen = mutableSetOf<String>()
        val list = mutableListOf<InstalledAppItem>()
        for (resolve in activities) {
            val pkg = resolve.activityInfo?.packageName ?: continue
            if (pkg == packageName || !seen.add(pkg)) continue
            val name = resolve.loadLabel(packageManager)?.toString()?.trim().orEmpty().ifBlank { pkg }
            val initials = name
                .split(" ")
                .filter { it.isNotBlank() }
                .take(2)
                .joinToString("") { it.first().uppercaseChar().toString() }
                .ifBlank { "AP" }
            val color = palette[(pkg.hashCode() and Int.MAX_VALUE) % palette.size]
            list.add(InstalledAppItem(pkg, name, initials, color))
        }
        return list.sortedBy { it.appName.lowercase(Locale.getDefault()) }
    }

    companion object {
        private const val TAB_APPS = "apps"
        private const val TAB_BACKGROUND = "background"
        private const val TAB_ACTIVITY = "activity"
        private const val TAB_SETTINGS = "settings"
    }
}
