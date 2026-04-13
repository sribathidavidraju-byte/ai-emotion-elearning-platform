from io import BytesIO
from datetime import datetime
from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle
)
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.lib import colors


class ReportGenerator:
    def generate_class_report(self, students):
        buffer = BytesIO()
        doc = SimpleDocTemplate(buffer)

        styles = getSampleStyleSheet()
        style = styles["Normal"]
        title_style = styles["Title"]

        story = []

        # Title
        story.append(
            Paragraph(
                "AI Emotion Classroom Session Report",
                title_style
            )
        )
        story.append(
            Paragraph(
                f"Generated: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}",
                style
            )
        )
        story.append(Spacer(1, 0.25 * inch))

        total_students = len(students)

        if total_students == 0:
            avg_attention = 0
            distracted = 0
            happy_count = 0
        else:
            avg_attention = round(
                sum(s.get("attentionScore", 0) for s in students)
                / total_students
            )

            distracted = len(
                [
                    s for s in students
                    if s.get("attentionStatus") in [
                        "sleepy",
                        "looking-away"
                    ]
                ]
            )

            happy_count = len(
                [s for s in students if s.get("emotion") == "happy"]
            )

        # Summary table
        data = [
            ["Metric", "Value"],
            ["Students", str(total_students)],
            ["Average Attention", f"{avg_attention}%"],
            ["Distracted Count", str(distracted)],
            ["Positive Emotion", str(happy_count)],
        ]

        table = Table(data)
        table.setStyle(
            TableStyle(
                [
                    ("BACKGROUND", (0, 0), (-1, 0), colors.grey),
                    ("TEXTCOLOR", (0, 0), (-1, 0), colors.whitesmoke),
                    ("GRID", (0, 0), (-1, -1), 1, colors.black),
                    ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ]
            )
        )

        story.append(table)
        story.append(Spacer(1, 0.25 * inch))

        # AI Insight
        if avg_attention >= 75:
            insight = (
                "AI Insight: Classroom engagement remained strong "
                "for most of the session."
            )
        else:
            insight = (
                "AI Insight: Focus levels dropped during the session. "
                "Teacher intervention recommended."
            )

        story.append(Paragraph(insight, style))
        story.append(Spacer(1, 0.2 * inch))

        # Student list
        story.append(Paragraph("Student Breakdown", styles["Heading2"]))

        for idx, student in enumerate(students, start=1):
          name = student.get("name", f"Student {idx}")
          emotion = student.get("emotion", "neutral")
          attention = student.get("attentionScore", 0)
          status = student.get("attentionStatus", "unknown")

          story.append(
              Paragraph(
                  f"{idx}. {name} — Emotion: {emotion}, "
                  f"Attention: {attention}%, Status: {status}",
                  style
              )
          )

        doc.build(story)
        buffer.seek(0)

        return buffer